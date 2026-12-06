<?php
// Admin / moderation dashboard routes

if (!function_exists('opstop_require_staff')) {
function opstop_require_staff($user) {
    $role = $user['role'] ?? '';
    if (!$user || !in_array($role, ['admin', 'moderator'], true)) {
        jsonResponse(['error' => 'Forbidden'], 403);
    }
}
}

if (!function_exists('opstop_admin_avatar_url')) {
function opstop_admin_avatar_url(?array $user): ?string {
    if (!$user) return null;
    $avatar = $user['avatar'] ?? ($user['photo_url'] ?? null);
    return $avatar ?: null;
}
}

if (!function_exists('opstop_relative_visit')) {
function opstop_relative_visit(?string $dt): string {
    if (!$dt) return 'nunca';
    $ts = strtotime($dt);
    if (!$ts) return 'desconhecido';
    $diff = time() - $ts;
    if ($diff < 60) return 'agora';
    if ($diff < 3600) return floor($diff / 60) . ' min';
    if ($diff < 86400) return floor($diff / 3600) . ' h';
    if ($diff < 86400 * 30) return floor($diff / 86400) . ' dias';
    return floor($diff / (86400 * 30)) . ' meses';
}
}

// Overview metrics
if ($path === '/admin/overview' && $method === 'GET') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    opstop_require_staff($user);

    $dayAgo = date('Y-m-d H:i:s', time() - 86400);
    $weekAgo = date('Y-m-d H:i:s', time() - 7 * 86400);

    $totalUsers = (int) $database->count('users');
    $totalPosts = (int) $database->count('posts', ['isActive' => 1]);
    $totalComments = (int) $database->count('comments', ['isActive' => 1]);
    $pendingReports = (int) $database->count('reports', ['status' => 'pending']);

    $banned = 0;
    $staffCount = 0;
    $plusUsers = 0;
    $premiumUsers = 0;
    $pendingPayments = 0;
    $newUsers7d = 0;
    $posts24h = 0;
    $comments24h = 0;
    $activeAds = 0;
    $inactiveAds = 0;
    $adViews = 0;
    $adClicks = 0;
    $logins24h = 0;

    try { $banned = (int) $database->count('users', ['is_banned' => 1]); } catch (Throwable $e) {}
    try { $staffCount = (int) $database->count('users', ['role' => ['admin', 'moderator']]); } catch (Throwable $e) {}
    try { $plusUsers = (int) $database->count('users', ['subscription_status' => 'plus']); } catch (Throwable $e) {}
    try { $premiumUsers = (int) $database->count('users', ['subscription_status' => 'premium']); } catch (Throwable $e) {}
    try {
        $pendingPayments = (int) $database->count('users', [
            'subscription_payment_status' => ['pending', 'awaiting', 'manual'],
        ]);
    } catch (Throwable $e) {
        try {
            $pendingPayments = (int) $database->count('users', [
                'subscription_status' => ['plus', 'premium'],
                'subscription_payment_status' => 'pending',
            ]);
        } catch (Throwable $e2) {}
    }
    try { $newUsers7d = (int) $database->count('users', ['created_at[>=]' => $weekAgo]); } catch (Throwable $e) {}
    try { $posts24h = (int) $database->count('posts', ['createdAt[>=]' => $dayAgo]); } catch (Throwable $e) {
        try { $posts24h = (int) $database->count('posts', ['created_at[>=]' => $dayAgo]); } catch (Throwable $e2) {}
    }
    try { $comments24h = (int) $database->count('comments', ['createdAt[>=]' => $dayAgo]); } catch (Throwable $e) {
        try { $comments24h = (int) $database->count('comments', ['created_at[>=]' => $dayAgo]); } catch (Throwable $e2) {}
    }
    try { $activeAds = (int) $database->count('ads', ['active' => 1]); } catch (Throwable $e) {}
    try { $inactiveAds = (int) $database->count('ads', ['active' => 0]); } catch (Throwable $e) {}
    try {
        $adRows = $database->select('ads', ['views', 'clicks']) ?: [];
        foreach ($adRows as $a) {
            $adViews += (int) ($a['views'] ?? 0);
            $adClicks += (int) ($a['clicks'] ?? 0);
        }
    } catch (Throwable $e) {}
    try {
        $logins24h = (int) $database->count('login_logs', ['created_at[>=]' => $dayAgo]);
    } catch (Throwable $e) {}

    $attention = [];
    if ($pendingReports > 0) {
        $attention[] = ['key' => 'reports', 'label' => 'Denúncias pendentes', 'count' => $pendingReports, 'tab' => 'reports', 'severity' => 'high'];
    }
    if ($pendingPayments > 0) {
        $attention[] = ['key' => 'payments', 'label' => 'Subscrições a confirmar', 'count' => $pendingPayments, 'tab' => 'plans', 'severity' => 'medium'];
    }
    if ($banned > 0) {
        $attention[] = ['key' => 'banned', 'label' => 'Contas banidas', 'count' => $banned, 'tab' => 'users', 'severity' => 'low'];
    }
    if ($activeAds === 0) {
        $attention[] = ['key' => 'ads', 'label' => 'Sem anúncios ativos', 'count' => 0, 'tab' => 'ads', 'severity' => 'low'];
    }

    $newUsersToday = 0;
    $newUsers30d = 0;
    $active7d = 0;
    $todayStart = date('Y-m-d 00:00:00');
    $monthAgo = date('Y-m-d H:i:s', time() - 30 * 86400);
    try { $newUsersToday = (int) $database->count('users', ['created_at[>=]' => $todayStart]); } catch (Throwable $e) {}
    try { $newUsers30d = (int) $database->count('users', ['created_at[>=]' => $monthAgo]); } catch (Throwable $e) {}
    try {
        $active7d = (int) $database->count('users', [
            'OR' => [
                'last_seen_at[>=]' => $weekAgo,
                'last_login_at[>=]' => $weekAgo,
            ],
        ]);
    } catch (Throwable $e) {}

    jsonResponse([
        'success' => true,
        'overview' => [
            'users' => $totalUsers,
            'posts' => $totalPosts,
            'comments' => $totalComments,
            'pendingReports' => $pendingReports,
            'logins24h' => $logins24h,
            'banned' => $banned,
            'staff' => $staffCount,
            'plusUsers' => $plusUsers,
            'premiumUsers' => $premiumUsers,
            'paidUsers' => $plusUsers + $premiumUsers,
            'pendingPayments' => $pendingPayments,
            'newUsersToday' => $newUsersToday,
            'newUsers7d' => $newUsers7d,
            'newUsers30d' => $newUsers30d,
            'active7d' => $active7d,
            'posts24h' => $posts24h,
            'comments24h' => $comments24h,
            'activeAds' => $activeAds,
            'inactiveAds' => $inactiveAds,
            'adViews' => $adViews,
            'adClicks' => $adClicks,
            'attention' => $attention,
        ],
    ]);
}

// User growth / access analytics for admin
if ($path === '/admin/analytics' && $method === 'GET') {
    $routeHandled = true;
    $staff = getCurrentUser($database);
    opstop_require_staff($staff);
    if (($staff['role'] ?? '') !== 'admin') {
        jsonResponse(['error' => 'Forbidden'], 403);
    }

    $days = min(max((int) ($queryParams['days'] ?? 30), 7), 90);
    $recentLimit = min(max((int) ($queryParams['recent'] ?? 40), 10), 100);
    $pdo = $database->pdo;

    $todayStart = date('Y-m-d 00:00:00');
    $weekAgo = date('Y-m-d H:i:s', time() - 7 * 86400);
    $monthAgo = date('Y-m-d H:i:s', time() - 30 * 86400);
    $rangeStart = date('Y-m-d 00:00:00', time() - ($days - 1) * 86400);

    $totals = [
        'users' => (int) $database->count('users'),
        'newToday' => 0,
        'new7d' => 0,
        'new30d' => 0,
        'activeToday' => 0,
        'active7d' => 0,
        'neverSeen' => 0,
        'withDistrict' => 0,
        'logins24h' => 0,
    ];
    try { $totals['newToday'] = (int) $database->count('users', ['created_at[>=]' => $todayStart]); } catch (Throwable $e) {}
    try { $totals['new7d'] = (int) $database->count('users', ['created_at[>=]' => $weekAgo]); } catch (Throwable $e) {}
    try { $totals['new30d'] = (int) $database->count('users', ['created_at[>=]' => $monthAgo]); } catch (Throwable $e) {}
    try {
        $totals['activeToday'] = (int) $database->count('users', [
            'OR' => [
                'last_seen_at[>=]' => $todayStart,
                'last_login_at[>=]' => $todayStart,
            ],
        ]);
    } catch (Throwable $e) {}
    try {
        $totals['active7d'] = (int) $database->count('users', [
            'OR' => [
                'last_seen_at[>=]' => $weekAgo,
                'last_login_at[>=]' => $weekAgo,
            ],
        ]);
    } catch (Throwable $e) {}
    try {
        $stmt = $pdo->query("SELECT COUNT(*) FROM users WHERE (last_seen_at IS NULL OR TRIM(last_seen_at) = '') AND (last_login_at IS NULL OR TRIM(last_login_at) = '')");
        $totals['neverSeen'] = (int) $stmt->fetchColumn();
    } catch (Throwable $e) {}
    try {
        $stmt = $pdo->query("SELECT COUNT(*) FROM users WHERE residence_district IS NOT NULL AND TRIM(residence_district) <> ''");
        $totals['withDistrict'] = (int) $stmt->fetchColumn();
    } catch (Throwable $e) {}
    try { $totals['logins24h'] = (int) $database->count('login_logs', ['created_at[>=]' => date('Y-m-d H:i:s', time() - 86400)]); } catch (Throwable $e) {}

    $signupsByDay = [];
    $loginsByDay = [];
    $activeByDay = [];
    try {
        $stmt = $pdo->prepare("SELECT DATE(created_at) AS d, COUNT(*) AS c FROM users WHERE created_at >= ? GROUP BY DATE(created_at) ORDER BY d ASC");
        $stmt->execute([$rangeStart]);
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $signupsByDay[$row['d']] = (int) $row['c'];
        }
    } catch (Throwable $e) {}
    try {
        $stmt = $pdo->prepare("SELECT DATE(created_at) AS d, COUNT(*) AS c FROM login_logs WHERE created_at >= ? GROUP BY DATE(created_at) ORDER BY d ASC");
        $stmt->execute([$rangeStart]);
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $loginsByDay[$row['d']] = (int) $row['c'];
        }
    } catch (Throwable $e) {}
    try {
        $stmt = $pdo->prepare(
            "SELECT DATE(COALESCE(last_seen_at, last_login_at)) AS d, COUNT(*) AS c
             FROM users
             WHERE COALESCE(last_seen_at, last_login_at) >= ?
             GROUP BY DATE(COALESCE(last_seen_at, last_login_at))
             ORDER BY d ASC"
        );
        $stmt->execute([$rangeStart]);
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            if (!empty($row['d'])) {
                $activeByDay[$row['d']] = (int) $row['c'];
            }
        }
    } catch (Throwable $e) {}

    $series = [];
    for ($i = $days - 1; $i >= 0; $i--) {
        $d = date('Y-m-d', time() - $i * 86400);
        $series[] = [
            'date' => $d,
            'label' => date('d/m', strtotime($d)),
            'signups' => $signupsByDay[$d] ?? 0,
            'logins' => $loginsByDay[$d] ?? 0,
            'activeUsers' => $activeByDay[$d] ?? 0,
        ];
    }

    $byDistrict = [];
    try {
        $stmt = $pdo->query(
            "SELECT
                COALESCE(NULLIF(TRIM(residence_district), ''), '(sem distrito)') AS district,
                COUNT(*) AS total,
                SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS new7d,
                SUM(CASE WHEN COALESCE(last_seen_at, last_login_at) >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS active7d
             FROM users
             GROUP BY district
             ORDER BY total DESC
             LIMIT 30"
        );
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $byDistrict[] = [
                'district' => $row['district'],
                'total' => (int) $row['total'],
                'new7d' => (int) $row['new7d'],
                'active7d' => (int) $row['active7d'],
            ];
        }
    } catch (Throwable $e) {}

    $byPlan = [];
    try {
        $stmt = $pdo->query(
            "SELECT COALESCE(subscription_status, 'free') AS plan, COUNT(*) AS total
             FROM users GROUP BY plan ORDER BY total DESC"
        );
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $byPlan[] = ['plan' => $row['plan'], 'total' => (int) $row['total']];
        }
    } catch (Throwable $e) {}

    $byVehicle = [];
    try {
        $stmt = $pdo->query(
            "SELECT
                COALESCE(NULLIF(TRIM(vehicle_type), ''), '(não indicado)') AS vehicle,
                COUNT(*) AS total
             FROM users GROUP BY vehicle ORDER BY total DESC LIMIT 15"
        );
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $byVehicle[] = ['vehicle' => $row['vehicle'], 'total' => (int) $row['total']];
        }
    } catch (Throwable $e) {}

    $recentUsers = [];
    try {
        $rows = $database->select('users', [
            'id', 'username', 'name', 'email', 'avatar', 'photo_url', 'role',
            'subscription_status', 'residence_district', 'city', 'concelho',
            'created_at', 'last_seen_at', 'last_login_at', 'last_login_ip', 'is_banned',
        ], [
            'ORDER' => ['created_at' => 'DESC'],
            'LIMIT' => $recentLimit,
        ]) ?: [];
        foreach ($rows as $row) {
            $recentUsers[] = [
                'id' => $row['id'],
                'username' => $row['username'] ?? null,
                'name' => $row['name'] ?? null,
                'email' => $row['email'] ?? null,
                'avatarUrl' => opstop_admin_avatar_url($row),
                'role' => $row['role'] ?? 'user',
                'plan' => $row['subscription_status'] ?? 'free',
                'district' => $row['residence_district'] ?: null,
                'city' => $row['city'] ?: null,
                'concelho' => $row['concelho'] ?: null,
                'createdAt' => $row['created_at'] ?? null,
                'lastSeenAt' => $row['last_seen_at'] ?? null,
                'lastLoginAt' => $row['last_login_at'] ?? null,
                'lastLoginIp' => $row['last_login_ip'] ?? null,
                'lastVisitLabel' => opstop_relative_visit($row['last_seen_at'] ?? $row['last_login_at'] ?? null),
                'isBanned' => !empty($row['is_banned']),
            ];
        }
    } catch (Throwable $e) {}

    $lastAccess = [];
    try {
        $stmt = $pdo->prepare(
            "SELECT id, username, name, email, avatar, photo_url, role, subscription_status,
                    residence_district, city, concelho, created_at, last_seen_at, last_login_at, last_login_ip, is_banned,
                    COALESCE(last_seen_at, last_login_at) AS last_access
             FROM users
             WHERE COALESCE(last_seen_at, last_login_at) IS NOT NULL
               AND COALESCE(last_seen_at, last_login_at) <> ''
             ORDER BY last_access DESC
             LIMIT ?"
        );
        $stmt->bindValue(1, $recentLimit, PDO::PARAM_INT);
        $stmt->execute();
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $lastAccess[] = [
                'id' => $row['id'],
                'username' => $row['username'] ?? null,
                'name' => $row['name'] ?? null,
                'email' => $row['email'] ?? null,
                'avatarUrl' => opstop_admin_avatar_url($row),
                'role' => $row['role'] ?? 'user',
                'plan' => $row['subscription_status'] ?? 'free',
                'district' => $row['residence_district'] ?: null,
                'city' => $row['city'] ?: null,
                'concelho' => $row['concelho'] ?: null,
                'createdAt' => $row['created_at'] ?? null,
                'lastSeenAt' => $row['last_seen_at'] ?? null,
                'lastLoginAt' => $row['last_login_at'] ?? null,
                'lastLoginIp' => $row['last_login_ip'] ?? null,
                'lastAccessAt' => $row['last_access'] ?? null,
                'lastVisitLabel' => opstop_relative_visit($row['last_access'] ?? null),
                'isBanned' => !empty($row['is_banned']),
            ];
        }
    } catch (Throwable $e) {}

    jsonResponse([
        'success' => true,
        'days' => $days,
        'totals' => $totals,
        'series' => $series,
        'byDistrict' => $byDistrict,
        'byPlan' => $byPlan,
        'byVehicle' => $byVehicle,
        'recentSignups' => $recentUsers,
        'lastAccess' => $lastAccess,
        'generatedAt' => date('c'),
    ]);
}

// Subscription / payment queue for admin
if ($path === '/admin/subscriptions' && $method === 'GET') {
    $routeHandled = true;
    $staff = getCurrentUser($database);
    opstop_require_staff($staff);
    if (($staff['role'] ?? '') !== 'admin') {
        jsonResponse(['error' => 'Forbidden'], 403);
    }

    $limit = min(max((int) ($queryParams['limit'] ?? 80), 1), 200);
    $filter = strtolower((string) ($queryParams['filter'] ?? 'paid')); // paid|pending|all

    $where = ['ORDER' => ['updated_at' => 'DESC'], 'LIMIT' => $limit];
    if ($filter === 'pending') {
        $where['subscription_payment_status'] = ['pending', 'awaiting', 'manual'];
    } elseif ($filter === 'paid') {
        $where['subscription_status'] = ['plus', 'premium'];
    }

    $rows = [];
    try {
        $rows = $database->select('users', [
            'id', 'email', 'username', 'name', 'role', 'subscription_status',
            'subscription_expiry', 'subscription_payment_status', 'subscription_notes',
            'created_at', 'updated_at', 'last_seen_at', 'last_login_at', 'is_banned',
        ], $where) ?: [];
    } catch (Throwable $e) {
        // fallback without updated_at ordering
        unset($where['ORDER']);
        $where['ORDER'] = ['created_at' => 'DESC'];
        try {
            $rows = $database->select('users', '*', $where) ?: [];
        } catch (Throwable $e2) {
            $rows = [];
        }
    }

    $out = [];
    foreach ($rows as $row) {
        if ($filter === 'paid' && !in_array(($row['subscription_status'] ?? 'free'), ['plus', 'premium'], true)) {
            continue;
        }
        $out[] = [
            'id' => $row['id'],
            'email' => $row['email'] ?? null,
            'username' => $row['username'] ?? null,
            'name' => $row['name'] ?? null,
            'role' => $row['role'] ?? 'user',
            'subscription_status' => $row['subscription_status'] ?? 'free',
            'subscription_expiry' => $row['subscription_expiry'] ?? null,
            'subscription_payment_status' => $row['subscription_payment_status'] ?? 'none',
            'subscription_notes' => $row['subscription_notes'] ?? null,
            'is_banned' => (int) ($row['is_banned'] ?? 0),
            'created_at' => $row['created_at'] ?? null,
            'lastVisitLabel' => opstop_relative_visit($row['last_seen_at'] ?? $row['last_login_at'] ?? null),
        ];
    }

    jsonResponse(['success' => true, 'subscriptions' => $out]);
}

// Recent comments for staff moderation
if ($path === '/admin/comments' && $method === 'GET') {
    $routeHandled = true;
    $staff = getCurrentUser($database);
    opstop_require_staff($staff);

    $limit = min(max((int) ($queryParams['limit'] ?? 50), 1), 150);
    $rows = [];
    try {
        $rows = $database->select('comments', '*', [
            'isActive' => 1,
            'ORDER' => ['createdAt' => 'DESC'],
            'LIMIT' => $limit,
        ]) ?: [];
    } catch (Throwable $e) {
        try {
            $rows = $database->select('comments', '*', [
                'ORDER' => ['created_at' => 'DESC'],
                'LIMIT' => $limit,
            ]) ?: [];
        } catch (Throwable $e2) {
            $rows = [];
        }
    }

    $out = [];
    foreach ($rows as $c) {
        $uid = $c['userId'] ?? $c['author_id'] ?? null;
        $u = $uid ? $database->get('users', ['id', 'username', 'name', 'avatar', 'photo_url'], ['id' => $uid]) : null;
        $out[] = [
            'id' => $c['id'],
            'postId' => $c['postId'] ?? $c['post_id'] ?? null,
            'userId' => $uid,
            'username' => $u['username'] ?? null,
            'avatarUrl' => opstop_admin_avatar_url($u),
            'content' => $c['content'] ?? '',
            'createdAt' => $c['createdAt'] ?? $c['created_at'] ?? null,
        ];
    }

    jsonResponse(['success' => true, 'comments' => $out]);
}

// Login / moderation logs
if ($path === '/admin/logs' && $method === 'GET') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    opstop_require_staff($user);

    $type = strtolower((string) ($queryParams['type'] ?? 'login'));
    $limit = min(max((int) ($queryParams['limit'] ?? 50), 1), 200);
    $userId = trim((string) ($queryParams['userId'] ?? ''));

    if ($type === 'moderation') {
        $where = ['ORDER' => ['created_at' => 'DESC'], 'LIMIT' => $limit];
        $rows = $database->select('moderation_logs', '*', $where) ?: [];
        jsonResponse(['success' => true, 'logs' => $rows]);
    }

    $where = ['ORDER' => ['created_at' => 'DESC'], 'LIMIT' => $limit];
    if ($userId !== '') {
        $where['user_id'] = $userId;
    }
    $rows = [];
    try {
        $rows = $database->select('login_logs', '*', $where) ?: [];
    } catch (Throwable $e) {
        jsonResponse(['success' => true, 'logs' => [], 'warning' => 'login_logs unavailable']);
    }

    // Attach username without exposing bulk emails to non-admins for unrelated users
    $out = [];
    foreach ($rows as $row) {
        $u = $database->get('users', ['id', 'username', 'name', 'avatar', 'photo_url'], ['id' => $row['user_id']]);
        $out[] = [
            'id' => $row['id'],
            'userId' => $row['user_id'],
            'username' => $u['username'] ?? null,
            'name' => $u['name'] ?? null,
            'avatarUrl' => opstop_admin_avatar_url($u),
            'email' => ($user['role'] === 'admin') ? ($row['email'] ?? null) : null,
            'ip' => $row['ip'],
            'userAgent' => $row['user_agent'],
            'geo' => $row['geo'],
            'createdAt' => $row['created_at'],
        ];
    }
    jsonResponse(['success' => true, 'logs' => $out]);
}

// User detail for admin (activity + logins)
if (preg_match('#^/admin/users/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    $staff = getCurrentUser($database);
    opstop_require_staff($staff);

    $target = $database->get('users', '*', ['id' => $matches[1]]);
    if (!$target) {
        jsonResponse(['error' => 'User not found'], 404);
    }
    unset($target['password']);
    if (($staff['role'] ?? '') !== 'admin') {
        unset($target['email']);
    }

    $posts = $database->select('posts', ['id', 'description', 'category', 'district', 'isActive', 'createdAt'], [
        'userId' => $target['id'],
        'ORDER' => ['createdAt' => 'DESC'],
        'LIMIT' => 30,
    ]) ?: [];
    $comments = $database->select('comments', ['id', 'content', 'postId', 'isActive', 'createdAt', 'moderation_status'], [
        'OR' => [
            'userId' => $target['id'],
            'author_id' => $target['id'],
        ],
        'ORDER' => ['createdAt' => 'DESC'],
        'LIMIT' => 30,
    ]) ?: [];
    $logins = [];
    try {
        $logins = $database->select('login_logs', '*', [
            'user_id' => $target['id'],
            'ORDER' => ['created_at' => 'DESC'],
            'LIMIT' => 20,
        ]) ?: [];
    } catch (Throwable $e) {}

    $target['avatarUrl'] = opstop_admin_avatar_url($target);
    $target['lastVisitLabel'] = opstop_relative_visit($target['last_seen_at'] ?? $target['last_login_at'] ?? null);

    jsonResponse([
        'success' => true,
        'user' => $target,
        'posts' => $posts,
        'comments' => $comments,
        'logins' => array_map(function ($r) {
            return [
                'id' => $r['id'],
                'ip' => $r['ip'],
                'userAgent' => $r['user_agent'],
                'createdAt' => $r['created_at'],
            ];
        }, $logins),
        'stats' => [
            'posts' => (int) $database->count('posts', ['userId' => $target['id']]),
            'comments' => (int) $database->count('comments', ['OR' => ['userId' => $target['id'], 'author_id' => $target['id']]]),
        ],
    ]);
}

// Content moderation: offensive keywords + mutual report conflicts
if ($path === '/admin/moderation/flags' && $method === 'GET') {
    $routeHandled = true;
    $staff = getCurrentUser($database);
    opstop_require_staff($staff);

    $keywords = [];
    try {
        $keywords = $database->select('moderation_keywords', '*', ['active' => 1]) ?: [];
    } catch (Throwable $e) {
        $keywords = [
            ['word' => 'caralho', 'severity' => 'high'],
            ['word' => 'foda', 'severity' => 'high'],
            ['word' => 'merda', 'severity' => 'medium'],
            ['word' => 'puta', 'severity' => 'high'],
        ];
    }

    $posts = $database->select('posts', ['id', 'userId', 'description', 'createdAt', 'isActive'], [
        'isActive' => 1,
        'ORDER' => ['createdAt' => 'DESC'],
        'LIMIT' => 200,
    ]) ?: [];
    $comments = $database->select('comments', ['id', 'userId', 'author_id', 'content', 'postId', 'createdAt', 'isActive'], [
        'isActive' => 1,
        'ORDER' => ['createdAt' => 'DESC'],
        'LIMIT' => 200,
    ]) ?: [];

    $flagged = [];
    foreach ($posts as $post) {
        $text = mb_strtolower((string) ($post['description'] ?? ''));
        foreach ($keywords as $kw) {
            $w = mb_strtolower($kw['word']);
            if ($w !== '' && mb_strpos($text, $w) !== false) {
                $flagged[] = [
                    'type' => 'post',
                    'id' => $post['id'],
                    'userId' => $post['userId'],
                    'preview' => mb_substr($post['description'], 0, 180),
                    'keyword' => $kw['word'],
                    'severity' => $kw['severity'] ?? 'medium',
                    'createdAt' => $post['createdAt'],
                ];
                break;
            }
        }
    }
    foreach ($comments as $c) {
        $text = mb_strtolower((string) ($c['content'] ?? ''));
        foreach ($keywords as $kw) {
            $w = mb_strtolower($kw['word']);
            if ($w !== '' && mb_strpos($text, $w) !== false) {
                $flagged[] = [
                    'type' => 'comment',
                    'id' => $c['id'],
                    'userId' => $c['userId'] ?: $c['author_id'],
                    'preview' => mb_substr($c['content'], 0, 180),
                    'keyword' => $kw['word'],
                    'severity' => $kw['severity'] ?? 'medium',
                    'createdAt' => $c['createdAt'],
                    'postId' => $c['postId'],
                ];
                break;
            }
        }
    }

    // Possible conflicts: users who reported each other (or same target repeatedly)
    $conflicts = [];
    try {
        $reps = $database->select('reports', ['id', 'reporter_id', 'target_id', 'target_type', 'reason', 'status', 'created_at'], [
            'ORDER' => ['created_at' => 'DESC'],
            'LIMIT' => 100,
        ]) ?: [];
        $byPair = [];
        foreach ($reps as $r) {
            if (($r['target_type'] ?? '') !== 'post' && ($r['target_type'] ?? '') !== 'comment') {
                continue;
            }
            $owner = null;
            if ($r['target_type'] === 'post') {
                $owner = $database->get('posts', 'userId', ['id' => $r['target_id']]);
            } else {
                $owner = $database->get('comments', 'userId', ['id' => $r['target_id']])
                    ?: $database->get('comments', 'author_id', ['id' => $r['target_id']]);
            }
            if (!$owner || $owner === $r['reporter_id']) continue;
            $pair = [$r['reporter_id'], $owner];
            sort($pair);
            $key = $pair[0] . '|' . $pair[1];
            $byPair[$key] = ($byPair[$key] ?? 0) + 1;
            if ($byPair[$key] >= 2) {
                $conflicts[$key] = [
                    'userA' => $pair[0],
                    'userB' => $pair[1],
                    'reportCount' => $byPair[$key],
                    'lastReason' => $r['reason'],
                ];
            }
        }
        $conflicts = array_values($conflicts);
    } catch (Throwable $e) {}

    jsonResponse([
        'success' => true,
        'flagged' => $flagged,
        'conflicts' => $conflicts,
        'keywords' => array_map(fn($k) => [
            'word' => $k['word'],
            'severity' => $k['severity'] ?? 'medium',
        ], $keywords),
    ]);
}
