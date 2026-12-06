<?php
// Messages routes — uses chats + chat_messages tables

if (!function_exists('opstop_chat_id_for_pair')) {
function opstop_chat_id_for_pair(string $a, string $b): string {
    $pair = [$a, $b];
    sort($pair, SORT_STRING);
    return 'chat_' . substr(hash('sha256', $pair[0] . '|' . $pair[1]), 0, 32);
}
}

if (!function_exists('opstop_find_or_create_chat')) {
function opstop_find_or_create_chat($database, string $userId, string $otherUserId): array {
    $chatId = opstop_chat_id_for_pair($userId, $otherUserId);
    $chat = $database->get('chats', '*', ['id' => $chatId]);
    if ($chat) {
        $chat['participants'] = json_decode($chat['participants'] ?? '[]', true) ?: [$userId, $otherUserId];
        return $chat;
    }
    $participants = [$userId, $otherUserId];
    sort($participants, SORT_STRING);
    $database->insert('chats', [
        'id' => $chatId,
        'participants' => json_encode($participants, JSON_UNESCAPED_UNICODE),
        'last_message' => null,
        'last_message_at' => null,
    ]);
    return [
        'id' => $chatId,
        'participants' => $participants,
        'last_message' => null,
        'last_message_at' => null,
    ];
}
}

if (!function_exists('opstop_user_public')) {
function opstop_user_public($database, string $userId): ?array {
    $u = $database->get('users', ['id', 'username', 'name', 'avatar', 'photo_url', 'subscription_status'], ['id' => $userId]);
    if (!$u) return null;
    $avatar = $u['avatar'] ?? ($u['photo_url'] ?? null);
    return [
        'id' => $u['id'],
        'username' => $u['username'],
        'name' => $u['name'],
        // email intentionally omitted — never expose emails in chat payloads
        'avatar' => $avatar,
        'avatarUrl' => $avatar,
        'subscription_status' => $u['subscription_status'] ?? 'free',
    ];
}
}

// Conversations for current user
if ($path === '/messages/conversations' && $method === 'GET') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => ['message' => 'Unauthorized', 'code' => 'UNAUTHORIZED']], 401);
    }
    $userId = $user['id'];

    $chats = $database->select('chats', '*', [
        'ORDER' => ['last_message_at' => 'DESC'],
    ]) ?: [];

    $conversations = [];
    foreach ($chats as $chat) {
        $participants = json_decode($chat['participants'] ?? '[]', true) ?: [];
        if (!in_array($userId, $participants, true)) {
            continue;
        }
        $otherId = null;
        foreach ($participants as $pid) {
            if ($pid !== $userId) {
                $otherId = $pid;
                break;
            }
        }
        if (!$otherId) {
            continue;
        }
        $profile = opstop_user_public($database, $otherId);
        $conversations[] = [
            'chatId' => $chat['id'],
            'userId' => $otherId,
            'userProfile' => $profile,
            'username' => $profile['username'] ?? null,
            'name' => $profile['name'] ?? null,
            'avatar' => $profile['avatar'] ?? null,
            'lastMessage' => $chat['last_message'] ? [
                'content' => $chat['last_message'],
                'createdAt' => $chat['last_message_at'],
                '$createdAt' => $chat['last_message_at'],
            ] : null,
            'lastMessageAt' => $chat['last_message_at'],
            'unreadCount' => 0,
            'unread' => false,
        ];
    }

    jsonResponse(['success' => true, 'conversations' => $conversations]);
}

// Messages with a specific user
if (preg_match('#^/messages/([a-zA-Z0-9_-]+)$#', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    $otherUserId = $matches[1];
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => ['message' => 'Unauthorized', 'code' => 'UNAUTHORIZED']], 401);
    }

    $chat = opstop_find_or_create_chat($database, $user['id'], $otherUserId);
    $rows = $database->select('chat_messages', '*', [
        'chat_id' => $chat['id'],
        'ORDER' => ['created_at' => 'ASC'],
    ]) ?: [];

    $messages = array_map(function ($row) {
        return [
            'id' => $row['id'],
            'chatId' => $row['chat_id'],
            'senderId' => $row['sender_id'],
            'content' => $row['text'],
            'mediaUrl' => $row['media_url'],
            'createdAt' => $row['created_at'],
            '$createdAt' => $row['created_at'],
        ];
    }, $rows);

    jsonResponse(['success' => true, 'messages' => $messages, 'chatId' => $chat['id']]);
}

// Send message
if ($path === '/messages' && $method === 'POST') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => ['message' => 'Unauthorized', 'code' => 'UNAUTHORIZED']], 401);
    }

    $receiverId = trim((string) ($body['receiverId'] ?? ''));
    $content = trim((string) ($body['content'] ?? ''));
    if ($receiverId === '' || $content === '') {
        jsonResponse(['error' => ['message' => 'Destinatário e mensagem são obrigatórios.', 'code' => 'VALIDATION_ERROR']], 400);
    }
    if (!$database->get('users', 'id', ['id' => $receiverId])) {
        jsonResponse(['error' => ['message' => 'Utilizador não encontrado.', 'code' => 'NOT_FOUND']], 404);
    }

    $chat = opstop_find_or_create_chat($database, $user['id'], $receiverId);
    $messageId = generateUuid();
    $now = (new DateTimeImmutable('now'))->format('Y-m-d H:i:s.v');
    $database->insert('chat_messages', [
        'id' => $messageId,
        'chat_id' => $chat['id'],
        'sender_id' => $user['id'],
        'text' => $content,
        'media_url' => null,
        'created_at' => $now,
    ]);
    $database->update('chats', [
        'last_message' => mb_substr($content, 0, 500),
        'last_message_at' => $now,
    ], ['id' => $chat['id']]);

    jsonResponse([
        'success' => true,
        'message' => [
            'id' => $messageId,
            'chatId' => $chat['id'],
            'senderId' => $user['id'],
            'content' => $content,
            'createdAt' => $now,
            '$createdAt' => $now,
        ],
    ], 201);
}

// Mark read (no per-message read flag in schema — acknowledge OK)
if (preg_match('#^/messages/([a-zA-Z0-9_-]+)/read$#', $path, $matches) && $method === 'PUT') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => ['message' => 'Unauthorized', 'code' => 'UNAUTHORIZED']], 401);
    }
    jsonResponse(['success' => true]);
}

// Delete conversation
if (preg_match('#^/messages/([a-zA-Z0-9_-]+)$#', $path, $matches) && $method === 'DELETE') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => ['message' => 'Unauthorized', 'code' => 'UNAUTHORIZED']], 401);
    }
    $otherUserId = $matches[1];
    $chatId = opstop_chat_id_for_pair($user['id'], $otherUserId);
    $database->delete('chat_messages', ['chat_id' => $chatId]);
    $database->delete('chats', ['id' => $chatId]);
    jsonResponse(['success' => true]);
}
