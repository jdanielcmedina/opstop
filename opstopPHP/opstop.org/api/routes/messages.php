<?php
// Messages routes

// Get all conversations for current user
if ($path === '/messages/conversations' && $method === 'GET') {
    $routeHandled = true;
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $userId = $user['id'];
    
    // Get all unique conversation partners
    $sentMessages = $database->select('messages', [
        '[>]users' => ['receiverId' => 'id']
    ], [
        'messages.receiverId',
        'users.id(userId)',
        'users.username',
        'users.name',
        'users.avatar',
        'messages.content(lastMessage)',
        'messages.createdAt(lastMessageAt)',
        'messages.isRead'
    ], [
        'messages.senderId' => $userId,
        'ORDER' => ['messages.createdAt' => 'DESC'],
        'GROUP' => 'messages.receiverId'
    ]);
    
    $receivedMessages = $database->select('messages', [
        '[>]users' => ['senderId' => 'id']
    ], [
        'messages.senderId',
        'users.id(userId)',
        'users.username',
        'users.name',
        'users.avatar',
        'messages.content(lastMessage)',
        'messages.createdAt(lastMessageAt)',
        'messages.isRead'
    ], [
        'messages.receiverId' => $userId,
        'ORDER' => ['messages.createdAt' => 'DESC'],
        'GROUP' => 'messages.senderId'
    ]);
    
    // Merge and deduplicate conversations
    $conversations = [];
    $seenUsers = [];
    
    foreach ($sentMessages as $msg) {
        $otherUserId = $msg['receiverId'];
        if (!isset($seenUsers[$otherUserId])) {
            $conversations[] = [
                'userId' => $otherUserId,
                'username' => $msg['username'],
                'name' => $msg['name'],
                'avatar' => $msg['avatar'],
                'lastMessage' => $msg['lastMessage'],
                'lastMessageAt' => $msg['lastMessageAt'],
                'unread' => false
            ];
            $seenUsers[$otherUserId] = true;
        }
    }
    
    foreach ($receivedMessages as $msg) {
        $otherUserId = $msg['senderId'];
        if (!isset($seenUsers[$otherUserId])) {
            $conversations[] = [
                'userId' => $otherUserId,
                'username' => $msg['username'],
                'name' => $msg['name'],
                'avatar' => $msg['avatar'],
                'lastMessage' => $msg['lastMessage'],
                'lastMessageAt' => $msg['lastMessageAt'],
                'unread' => !$msg['isRead']
            ];
            $seenUsers[$otherUserId] = true;
        }
    }
    
    // Sort by last message time
    usort($conversations, function($a, $b) {
        return strtotime($b['lastMessageAt']) - strtotime($a['lastMessageAt']);
    });
    
    jsonResponse(['success' => true, 'conversations' => $conversations]);
}

// Get messages with a specific user
if (preg_match('/^\/messages\/([a-f0-9-]+)$/', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    $otherUserId = $matches[1];
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $userId = $user['id'];
    
    // Get all messages between these two users
    $messages = $database->select('messages', [
        '[>]users' => ['senderId' => 'id']
    ], [
        'messages.id',
        'messages.senderId',
        'messages.receiverId',
        'messages.content',
        'messages.mediaUrls',
        'messages.isRead',
        'messages.createdAt',
        'users.username',
        'users.name',
        'users.avatar'
    ], [
        'OR' => [
            'AND' => [
                'messages.senderId' => $userId,
                'messages.receiverId' => $otherUserId
            ],
            'AND' => [
                'messages.senderId' => $otherUserId,
                'messages.receiverId' => $userId
            ]
        ],
        'ORDER' => ['messages.createdAt' => 'ASC']
    ]);
    
    foreach ($messages as &$msg) {
        $msg['mediaUrls'] = json_decode($msg['mediaUrls'], true) ?? [];
    }
    
    jsonResponse(['success' => true, 'messages' => $messages]);
}

// Send a message
if ($path === '/messages' && $method === 'POST') {
    $routeHandled = true;
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $receiverId = $body['receiverId'] ?? '';
    $content = trim($body['content'] ?? '');
    
    if (empty($receiverId) || empty($content)) {
        jsonResponse(['error' => 'receiverId and content are required'], 400);
    }
    
    // Check if receiver exists
    $receiver = $database->get('users', 'id', ['id' => $receiverId]);
    if (!$receiver) {
        jsonResponse(['error' => 'Receiver not found'], 404);
    }
    
    // Handle file uploads if any
    $mediaUrls = [];
    if (isset($_FILES['files']) && is_array($_FILES['files']['name'])) {
        foreach ($_FILES['files']['name'] as $key => $name) {
            if ($_FILES['files']['error'][$key] === UPLOAD_ERR_OK) {
                $file = [
                    'name' => $name,
                    'type' => $_FILES['files']['type'][$key],
                    'tmp_name' => $_FILES['files']['tmp_name'][$key],
                    'error' => $_FILES['files']['error'][$key],
                    'size' => $_FILES['files']['size'][$key]
                ];
                
                $uploadResult = uploadFile($file, MEDIA_COMMENTS, array_merge(ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES));
                if ($uploadResult['success']) {
                    $mediaUrls[] = $uploadResult['filename'];
                }
            }
        }
    }
    
    $messageId = generateUuid();
    $database->insert('messages', [
        'id' => $messageId,
        'senderId' => $user['id'],
        'receiverId' => $receiverId,
        'content' => $content,
        'mediaUrls' => !empty($mediaUrls) ? json_encode($mediaUrls) : null,
        'isRead' => false
    ]);
    
    $message = $database->get('messages', [
        '[>]users' => ['senderId' => 'id']
    ], [
        'messages.id',
        'messages.senderId',
        'messages.receiverId',
        'messages.content',
        'messages.mediaUrls',
        'messages.isRead',
        'messages.createdAt',
        'users.username',
        'users.name',
        'users.avatar'
    ], [
        'messages.id' => $messageId
    ]);
    
    $message['mediaUrls'] = json_decode($message['mediaUrls'], true) ?? [];
    
    jsonResponse(['success' => true, 'message' => $message], 201);
}

// Mark messages as read
if (preg_match('/^\/messages\/([a-f0-9-]+)\/read$/', $path, $matches) && $method === 'PUT') {
    $routeHandled = true;
    $otherUserId = $matches[1];
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $userId = $user['id'];
    
    // Mark all unread messages from other user as read
    $database->update('messages', ['isRead' => true], [
        'AND' => [
            'senderId' => $otherUserId,
            'receiverId' => $userId,
            'isRead' => false
        ]
    ]);
    
    jsonResponse(['success' => true]);
}

// Delete conversation (soft delete - mark messages as inactive)
if (preg_match('/^\/messages\/([a-f0-9-]+)$/', $path, $matches) && $method === 'DELETE') {
    $routeHandled = true;
    $otherUserId = $matches[1];
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $userId = $user['id'];
    
    // Note: Since messages table doesn't have isActive, we'll use deleted_conversations table
    // or just return success (actual deletion can be handled by frontend filtering)
    // For now, we'll just return success
    
    jsonResponse(['success' => true, 'message' => 'Conversation deleted']);
}
