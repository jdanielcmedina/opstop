<?php
// Support tickets — in-app channel (replaces WhatsApp for support/premium/ads).
// First staff reply emails the user once (first_reply_emailed).

if (!function_exists('opstop_tickets_ensure_schema')) {
function opstop_tickets_ensure_schema($database) {
    static $done = false;
    if ($done) return;
    $done = true;
    $pdo = $database->pdo ?? null;
    if (!$pdo) {
        error_log('[tickets] no PDO handle for schema ensure');
        return;
    }
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS support_tickets (
            id VARCHAR(36) PRIMARY KEY,
            user_id VARCHAR(36) NOT NULL,
            category VARCHAR(32) NOT NULL DEFAULT 'support',
            subject VARCHAR(255) NOT NULL,
            status VARCHAR(32) NOT NULL DEFAULT 'open',
            first_reply_emailed TINYINT(1) NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            INDEX idx_tickets_user (user_id),
            INDEX idx_tickets_status (status),
            INDEX idx_tickets_updated (updated_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    } catch (Throwable $e) {
        error_log('[tickets] create support_tickets: ' . $e->getMessage());
    }
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS support_ticket_messages (
            id VARCHAR(36) PRIMARY KEY,
            ticket_id VARCHAR(36) NOT NULL,
            user_id VARCHAR(36) NOT NULL,
            is_staff TINYINT(1) NOT NULL DEFAULT 0,
            body TEXT NOT NULL,
            created_at DATETIME NOT NULL,
            INDEX idx_ticket_msgs (ticket_id),
            INDEX idx_ticket_msgs_created (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    } catch (Throwable $e) {
        error_log('[tickets] create support_ticket_messages: ' . $e->getMessage());
    }
}
}

if (!function_exists('opstop_ticket_payload')) {
function opstop_ticket_payload($database, $ticket, $includeMessages = false) {
    $user = $database->get('users', ['id', 'username', 'name', 'email', 'avatar', 'photo_url'], ['id' => $ticket['user_id']]);
    $payload = [
        'id' => $ticket['id'],
        'userId' => $ticket['user_id'],
        'category' => $ticket['category'],
        'subject' => $ticket['subject'],
        'status' => $ticket['status'],
        'firstReplyEmailed' => (bool)($ticket['first_reply_emailed'] ?? 0),
        'createdAt' => $ticket['created_at'],
        'updatedAt' => $ticket['updated_at'],
        'user' => $user ? [
            'id' => $user['id'],
            'username' => $user['username'] ?? null,
            'name' => $user['name'] ?? null,
            'email' => $user['email'] ?? null,
            'avatarUrl' => $user['avatar'] ?? ($user['photo_url'] ?? null),
        ] : null,
    ];

    if ($includeMessages) {
        $rows = $database->select('support_ticket_messages', '*', [
            'ticket_id' => $ticket['id'],
            'ORDER' => ['created_at' => 'ASC'],
        ]) ?: [];
        $messages = [];
        foreach ($rows as $m) {
            $author = $database->get('users', ['id', 'username', 'name', 'role', 'avatar', 'photo_url'], ['id' => $m['user_id']]);
            $messages[] = [
                'id' => $m['id'],
                'ticketId' => $m['ticket_id'],
                'userId' => $m['user_id'],
                'isStaff' => (bool)$m['is_staff'],
                'body' => $m['body'],
                'createdAt' => $m['created_at'],
                'author' => $author ? [
                    'id' => $author['id'],
                    'username' => $author['username'] ?? null,
                    'name' => $author['name'] ?? null,
                    'role' => $author['role'] ?? 'user',
                    'avatarUrl' => $author['avatar'] ?? ($author['photo_url'] ?? null),
                ] : null,
            ];
        }
        $payload['messages'] = $messages;
    }

    return $payload;
}
}

if (!function_exists('opstop_ticket_send_first_reply_email')) {
function opstop_ticket_send_first_reply_email($database, $ticket, $replyBody) {
    if (!empty($ticket['first_reply_emailed'])) {
        return false;
    }
    $user = $database->get('users', ['email', 'username', 'name'], ['id' => $ticket['user_id']]);
    $email = strtolower(trim((string)($user['email'] ?? '')));
    if ($email === '' || !str_contains($email, '@')) {
        return false;
    }

    $name = $user['username'] ?: ($user['name'] ?: 'utilizador');
    $subject = 'OPSTOP · Resposta ao teu pedido de suporte';
    $safeSubject = htmlspecialchars((string)$ticket['subject'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safeBody = nl2br(htmlspecialchars(mb_substr((string)$replyBody, 0, 2000), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
    $appUrl = defined('APP_URL') ? rtrim(APP_URL, '/') : 'https://opstop.org';
    $link = $appUrl . '/support?ticket=' . urlencode($ticket['id']);

    $html = '<div style="font-family:sans-serif;line-height:1.5;color:#111">'
        . '<p>Olá ' . htmlspecialchars($name, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . ',</p>'
        . '<p>A equipa OPSTOP respondeu ao teu pedido <strong>' . $safeSubject . '</strong>.</p>'
        . '<blockquote style="border-left:3px solid #ef4444;padding-left:12px;margin:16px 0;color:#333">' . $safeBody . '</blockquote>'
        . '<p><a href="' . htmlspecialchars($link, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '" style="display:inline-block;background:#ef4444;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Ver conversa</a></p>'
        . '<p style="font-size:12px;color:#666">Este é o único email automático deste ticket. Continuamos a conversa na app.</p>'
        . '</div>';

    $text = "Olá {$name},\n\nA OPSTOP respondeu ao teu pedido \"{$ticket['subject']}\".\n\n"
        . mb_substr((string)$replyBody, 0, 2000) . "\n\nVer conversa: {$link}\n\n"
        . "Este é o único email automático deste ticket.";

    $ok = sendEmail($email, $subject, $html, $text);
    if ($ok) {
        $database->update('support_tickets', [
            'first_reply_emailed' => 1,
            'updated_at' => date('Y-m-d H:i:s'),
        ], ['id' => $ticket['id']]);
    }
    return $ok;
}
}

opstop_tickets_ensure_schema($database);

// List tickets
if ($path === '/tickets' && $method === 'GET') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $limit = min(max((int)($queryParams['limit'] ?? 50), 1), 100);
    $status = trim((string)($queryParams['status'] ?? ''));
    $isStaff = in_array($user['role'] ?? '', ['admin', 'moderator'], true);

    $where = ['ORDER' => ['updated_at' => 'DESC'], 'LIMIT' => $limit];
    if (!$isStaff) {
        $where['user_id'] = $user['id'];
    } elseif (!empty($queryParams['userId'])) {
        $where['user_id'] = trim((string)$queryParams['userId']);
    }
    if ($status !== '' && in_array($status, ['open', 'answered', 'closed'], true)) {
        $where['status'] = $status;
    }

    $rows = $database->select('support_tickets', '*', $where) ?: [];
    $tickets = array_map(fn($t) => opstop_ticket_payload($database, $t, false), $rows);
    jsonResponse(['success' => true, 'tickets' => $tickets]);
}

// Create ticket
if ($path === '/tickets' && $method === 'POST') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $category = strtolower(trim((string)($body['category'] ?? 'support')));
    if (!in_array($category, ['support', 'premium', 'ads', 'other'], true)) {
        $category = 'support';
    }
    $subject = trim((string)($body['subject'] ?? ''));
    $message = trim((string)($body['message'] ?? $body['body'] ?? ''));
    if ($subject === '') {
        $defaults = [
            'premium' => 'Pedido de subscrição Premium/Plus',
            'ads' => 'Pedido de publicidade / parcerias',
            'support' => 'Pedido de suporte',
            'other' => 'Contacto OPSTOP',
        ];
        $subject = $defaults[$category] ?? 'Contacto OPSTOP';
    }
    if ($message === '') {
        jsonResponse(['error' => 'Mensagem obrigatória'], 400);
    }
    if (mb_strlen($message) > 5000) {
        jsonResponse(['error' => 'Mensagem demasiado longa'], 400);
    }

    $now = date('Y-m-d H:i:s');
    $ticketId = generateUuid();
    $msgId = generateUuid();

    $database->insert('support_tickets', [
        'id' => $ticketId,
        'user_id' => $user['id'],
        'category' => $category,
        'subject' => mb_substr($subject, 0, 255),
        'status' => 'open',
        'first_reply_emailed' => 0,
        'created_at' => $now,
        'updated_at' => $now,
    ]);
    $database->insert('support_ticket_messages', [
        'id' => $msgId,
        'ticket_id' => $ticketId,
        'user_id' => $user['id'],
        'is_staff' => 0,
        'body' => $message,
        'created_at' => $now,
    ]);

    $ticket = $database->get('support_tickets', '*', ['id' => $ticketId]);
    jsonResponse(['success' => true, 'ticket' => opstop_ticket_payload($database, $ticket, true)], 201);
}

// Ticket stats (staff) — before /tickets/:id
if ($path === '/tickets/stats' && $method === 'GET') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user || !in_array($user['role'] ?? '', ['admin', 'moderator'], true)) {
        jsonResponse(['error' => 'Forbidden'], 403);
    }
    $open = (int)$database->count('support_tickets', ['status' => 'open']);
    $answered = (int)$database->count('support_tickets', ['status' => 'answered']);
    $closed = (int)$database->count('support_tickets', ['status' => 'closed']);
    jsonResponse([
        'success' => true,
        'stats' => [
            'open' => $open,
            'answered' => $answered,
            'closed' => $closed,
            'total' => $open + $answered + $closed,
        ],
    ]);
}

// Get ticket detail
if (preg_match('#^/tickets/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $ticket = $database->get('support_tickets', '*', ['id' => $matches[1]]);
    if (!$ticket) {
        jsonResponse(['error' => 'Ticket not found'], 404);
    }

    $isStaff = in_array($user['role'] ?? '', ['admin', 'moderator'], true);
    if (!$isStaff && $ticket['user_id'] !== $user['id']) {
        jsonResponse(['error' => 'Forbidden'], 403);
    }

    jsonResponse(['success' => true, 'ticket' => opstop_ticket_payload($database, $ticket, true)]);
}

// Update ticket status (staff or owner closing)
if (preg_match('#^/tickets/([A-Za-z0-9_-]+)$#', $path, $matches) && in_array($method, ['PATCH', 'PUT'], true)) {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $ticket = $database->get('support_tickets', '*', ['id' => $matches[1]]);
    if (!$ticket) {
        jsonResponse(['error' => 'Ticket not found'], 404);
    }

    $isStaff = in_array($user['role'] ?? '', ['admin', 'moderator'], true);
    if (!$isStaff && $ticket['user_id'] !== $user['id']) {
        jsonResponse(['error' => 'Forbidden'], 403);
    }

    $status = strtolower(trim((string)($body['status'] ?? '')));
    if (!in_array($status, ['open', 'answered', 'closed'], true)) {
        jsonResponse(['error' => 'Invalid status'], 400);
    }
    if (!$isStaff && $status !== 'closed') {
        jsonResponse(['error' => 'Só podes fechar o teu ticket'], 403);
    }

    $database->update('support_tickets', [
        'status' => $status,
        'updated_at' => date('Y-m-d H:i:s'),
    ], ['id' => $ticket['id']]);

    $fresh = $database->get('support_tickets', '*', ['id' => $ticket['id']]);
    jsonResponse(['success' => true, 'ticket' => opstop_ticket_payload($database, $fresh, true)]);
}

// Add message
if (preg_match('#^/tickets/([A-Za-z0-9_-]+)/messages$#', $path, $matches) && $method === 'POST') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $ticket = $database->get('support_tickets', '*', ['id' => $matches[1]]);
    if (!$ticket) {
        jsonResponse(['error' => 'Ticket not found'], 404);
    }

    $isStaff = in_array($user['role'] ?? '', ['admin', 'moderator'], true);
    if (!$isStaff && $ticket['user_id'] !== $user['id']) {
        jsonResponse(['error' => 'Forbidden'], 403);
    }

    $message = trim((string)($body['message'] ?? $body['body'] ?? ''));
    if ($message === '') {
        jsonResponse(['error' => 'Mensagem obrigatória'], 400);
    }
    if (mb_strlen($message) > 5000) {
        jsonResponse(['error' => 'Mensagem demasiado longa'], 400);
    }

    $now = date('Y-m-d H:i:s');
    $msgId = generateUuid();
    $database->insert('support_ticket_messages', [
        'id' => $msgId,
        'ticket_id' => $ticket['id'],
        'user_id' => $user['id'],
        'is_staff' => $isStaff ? 1 : 0,
        'body' => $message,
        'created_at' => $now,
    ]);

    $newStatus = $ticket['status'];
    if ($isStaff) {
        $newStatus = ($ticket['status'] === 'closed') ? 'closed' : 'answered';
    } else {
        $newStatus = ($ticket['status'] === 'closed') ? 'open' : $ticket['status'];
        if ($ticket['status'] === 'answered') {
            $newStatus = 'open';
        }
    }

    $database->update('support_tickets', [
        'status' => $newStatus,
        'updated_at' => $now,
    ], ['id' => $ticket['id']]);

    $emailed = false;
    if ($isStaff) {
        $freshTicket = $database->get('support_tickets', '*', ['id' => $ticket['id']]);
        $emailed = opstop_ticket_send_first_reply_email($database, $freshTicket, $message);
    }

    $fresh = $database->get('support_tickets', '*', ['id' => $ticket['id']]);
    jsonResponse([
        'success' => true,
        'emailSent' => (bool)$emailed,
        'ticket' => opstop_ticket_payload($database, $fresh, true),
    ]);
}

