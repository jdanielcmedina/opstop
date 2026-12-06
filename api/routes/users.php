<?php
use Medoo\Medoo;

// ---------------------------------------------------------------------------
// Users routes
// ---------------------------------------------------------------------------

if (!function_exists('opstop_user_stats')) {
function opstop_user_stats($database, $userId) {
    $stats = ['posts' => 0, 'comments' => 0, 'likesReceived' => 0];

    try {
        $stats['posts'] = (int)$database->count('posts', ['AND' => ['userId' => $userId, 'isActive' => 1]]);
    } catch (Throwable $e) {
        error_log('[USERS_STATS_POSTS] ' . $e->getMessage());
    }

    try {
        $stats['comments'] = (int)$database->count('comments', ['AND' => ['userId' => $userId, 'isActive' => 1]]);
    } catch (Throwable $e) {
        error_log('[USERS_STATS_COMMENTS] ' . $e->getMessage());
    }

    try {
        $postIds = $database->select('posts', 'id', ['AND' => ['userId' => $userId, 'isActive' => 1]]);
        $commentIds = $database->select('comments', 'id', ['AND' => ['userId' => $userId, 'isActive' => 1]]);
        $targets = array_merge(array_column($postIds, 'id'), array_column($commentIds, 'id'));
        if (!empty($targets)) {
            $stats['likesReceived'] = (int)$database->count('reactions', [
                'AND' => [
                    'targetId' => $targets,
                    'reactionType' => 'like',
                    'isActive' => 1
                ]
            ]);
        }
    } catch (Throwable $e) {
        error_log('[USERS_STATS_LIKES] ' . $e->getMessage());
    }

    return $stats;
}
}

if (!function_exists('opstop_user_payload')) {
function opstop_user_payload($database, $user, $includeEmail = true) {
    if (!$user) {
        return null;
    }

    unset($user['password']);

    $avatar = $user['avatar'] ?? ($user['photo_url'] ?? null);
    $user['avatar'] = $avatar;
    $user['avatarUrl'] = $avatar;

    foreach (['favoriteDistricts', 'districts', 'notification_settings', 'fcm_tokens'] as $field) {
        if (isset($user[$field]) && is_string($user[$field])) {
            $decoded = json_decode($user[$field], true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $user[$field] = $decoded;
            }
        }
    }

    // The SPA expects a tier slug ("novato", "bronze", ...) and calls
    // .toLowerCase() on it. The database stores a numeric level, so map it.
    $levelNames = ['novato', 'bronze', 'prata', 'ouro', 'platina', 'diamante'];
    $level = $user['level'] ?? null;
    if (is_int($level) || (is_string($level) && ctype_digit($level))) {
        $level = (int)$level;
        $points = (int)($user['points'] ?? 0);
        if ($points >= 2500) $slug = 'diamante';
        elseif ($points >= 1000) $slug = 'platina';
        elseif ($points >= 500) $slug = 'ouro';
        elseif ($points >= 250) $slug = 'prata';
        elseif ($points >= 100) $slug = 'bronze';
        else $slug = 'novato';
        $user['levelNumber'] = $level;
        $user['level'] = $slug;
    } elseif (!is_string($level) || $level === '') {
        $user['level'] = 'novato';
    } else {
        $user['level'] = strtolower($level);
        if (!in_array($user['level'], $levelNames, true)) {
            $user['level'] = 'novato';
        }
    }

    $user['createdAt'] = $user['createdAt'] ?? ($user['created_at'] ?? null);
    $user['stats'] = opstop_user_stats($database, $user['id']);

    if (!$includeEmail) {
        unset($user['email']);
    }

    return $user;
}
}

if (!function_exists('opstop_require_admin')) {
function opstop_require_admin($user) {
    if (!$user || ($user['role'] ?? '') !== 'admin') {
        jsonResponse(['error' => 'Forbidden'], 403);
    }
}
}

if (!function_exists('opstop_owner_email')) {
function opstop_owner_email(): string {
    return strtolower(trim((string) (defined('OPSTOP_OWNER_EMAIL') ? OPSTOP_OWNER_EMAIL : (getenv('OPSTOP_OWNER_EMAIL') ?: 'jdanielcmedina@gmail.com'))));
}
}

if (!function_exists('opstop_is_owner_account')) {
function opstop_is_owner_account(array $user): bool {
    $email = strtolower(trim((string) ($user['email'] ?? '')));
    return $email !== '' && $email === opstop_owner_email();
}
}

// Get current user profile (/users/me)
if ($path === '/users/me' && $method === 'GET') {
    $routeHandled = true;

    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    jsonResponse(['success' => true, 'user' => opstop_user_payload($database, $user, true)]);
}

// Update current user profile (/users/me and /users/profile)
if (($path === '/users/me' || $path === '/users/profile') && in_array($method, ['PUT', 'PATCH'], true)) {
    $routeHandled = true;

    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $updateData = [];

    if (isset($body['name'])) {
        $updateData['name'] = trim((string)$body['name']);
        $updateData['display_name'] = $updateData['name'];
    }
    if (isset($body['username'])) {
        $username = trim((string)$body['username']);
        if ($username !== '') {
            $taken = $database->get('users', 'id', ['AND' => ['username' => $username, 'id[!]' => $user['id']]]);
            if ($taken) {
                jsonResponse(['error' => 'Username already taken'], 409);
            }
            $updateData['username'] = $username;
        }
    }
    if (isset($body['website'])) {
        $updateData['website'] = trim((string)$body['website']);
    }
    if (isset($body['facebook'])) {
        $updateData['facebook'] = trim((string)$body['facebook']);
    }

    // Demographic / driver profile
    $profileFields = [
        'gender' => ['masculino', 'feminino', 'outro', 'prefer_not_to_say'],
        'age_bracket' => ['', '18-24', '25-34', '35-44', '45-54', '55-64', '65+', 'prefer_not_to_say'],
        'vehicle_type' => ['', 'ligeiro', 'motociclo', 'pesado', 'comercial', 'bicicleta', 'outro', 'nao_condutor'],
    ];
    foreach (['residence_district', 'city', 'concelho', 'vehicle_type', 'gender', 'age_bracket'] as $field) {
        $val = $body[$field] ?? $_POST[$field] ?? null;
        if ($val === null && $field === 'vehicle_type') {
            $val = $body['vehicleType'] ?? null;
        }
        if ($val === null && $field === 'age_bracket') {
            $val = $body['ageBracket'] ?? null;
        }
        if ($val === null && $field === 'residence_district') {
            $val = $body['district'] ?? null;
        }
        if ($val === null) continue;
        $val = is_string($val) ? trim($val) : $val;
        if (isset($profileFields[$field])) {
            if (!in_array($val, $profileFields[$field], true)) continue;
        } else {
            $val = substr((string) $val, 0, 128);
        }
        $updateData[$field] = $val;
    }

    if (isset($_POST['name'])) {
        $updateData['name'] = trim((string)$_POST['name']);
        $updateData['display_name'] = $updateData['name'];
    }
    if (isset($_POST['username'])) {
        $username = trim((string)$_POST['username']);
        if ($username !== '') {
            $taken = $database->get('users', 'id', ['AND' => ['username' => $username, 'id[!]' => $user['id']]]);
            if ($taken) {
                jsonResponse(['error' => 'Username already taken'], 409);
            }
            $updateData['username'] = $username;
        }
    }
    if (isset($_POST['website'])) {
        $updateData['website'] = trim((string)$_POST['website']);
    }
    if (isset($_POST['facebook'])) {
        $updateData['facebook'] = trim((string)$_POST['facebook']);
    }

    $favoriteDistricts = $body['favoriteDistricts'] ?? $_POST['favoriteDistricts'] ?? null;
    if ($favoriteDistricts !== null) {
        if (is_string($favoriteDistricts)) {
            $decoded = json_decode($favoriteDistricts, true);
            $favoriteDistricts = json_last_error() === JSON_ERROR_NONE ? $decoded : [$favoriteDistricts];
        }
        $updateData['favoriteDistricts'] = json_encode($favoriteDistricts);
    }

    // Avatar upload (accept both avatar and avatar[])
    $avatarFile = null;
    if (isset($_FILES['avatar']) && is_array($_FILES['avatar']['name'])) {
        if (($_FILES['avatar']['error'][0] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK) {
            $avatarFile = [
                'name' => $_FILES['avatar']['name'][0],
                'type' => $_FILES['avatar']['type'][0],
                'tmp_name' => $_FILES['avatar']['tmp_name'][0],
                'error' => $_FILES['avatar']['error'][0],
                'size' => $_FILES['avatar']['size'][0]
            ];
        }
    } elseif (isset($_FILES['avatar']) && ($_FILES['avatar']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK) {
        $avatarFile = $_FILES['avatar'];
    }

    if ($avatarFile) {
        $upload = uploadFile($avatarFile, MEDIA_AVATARS, ALLOWED_IMAGE_TYPES);
        if (empty($upload['success'])) {
            jsonResponse(['error' => 'Avatar upload failed', 'details' => $upload['error'] ?? null], 400);
        }
        if (!empty($user['avatar']) && strpos($user['avatar'], '/media/avatars/') !== false) {
            deleteFile(MEDIA_AVATARS . '/' . basename($user['avatar']));
        }
        $updateData['avatar'] = $upload['url'];
    }

    if (empty($updateData)) {
        jsonResponse(['error' => 'No data to update'], 400);
    }

    $database->update('users', $updateData, ['id' => $user['id']]);
    $updated = $database->get('users', '*', ['id' => $user['id']]);

    jsonResponse(['success' => true, 'user' => opstop_user_payload($database, $updated, true)]);
}

// List users (admin dashboard)
if ($path === '/users' && $method === 'GET') {
    $routeHandled = true;

    $currentUser = getCurrentUser($database);
    opstop_require_admin($currentUser);

    $search = trim((string)($queryParams['search'] ?? ''));
    $limit = min(max((int)($queryParams['limit'] ?? 50), 1), 200);
    $offset = max((int)($queryParams['offset'] ?? 0), 0);
    $role = trim((string)($queryParams['role'] ?? ''));
    $plan = trim((string)($queryParams['plan'] ?? $queryParams['subscription_status'] ?? ''));
    $banned = $queryParams['banned'] ?? null;

    $where = [];
    if ($search !== '') {
        $where['OR'] = [
            'email[~]' => $search,
            'username[~]' => $search,
            'name[~]' => $search
        ];
    }
    if ($role !== '' && in_array($role, ['user', 'moderator', 'admin'], true)) {
        $where['role'] = $role;
    }
    if ($plan !== '' && in_array($plan, ['free', 'plus', 'premium'], true)) {
        $where['subscription_status'] = $plan;
    }
    if ($banned === '1' || $banned === 'true') {
        $where['is_banned'] = 1;
    } elseif ($banned === '0' || $banned === 'false') {
        $where['is_banned'] = 0;
    }

    $sort = strtolower(trim((string) ($queryParams['sort'] ?? 'created')));
    $order = ['created_at' => 'DESC'];
    if ($sort === 'last_seen' || $sort === 'last_access' || $sort === 'seen') {
        // Prefer last_seen_at, fall back to last_login_at via SQL when possible
        $order = ['last_seen_at' => 'DESC', 'last_login_at' => 'DESC', 'created_at' => 'DESC'];
    } elseif ($sort === 'login') {
        $order = ['last_login_at' => 'DESC', 'created_at' => 'DESC'];
    }

    $rows = $database->select('users', '*', array_merge($where, [
        'ORDER' => $order,
        'LIMIT' => [$offset, $limit]
    ]));

    $users = [];
    foreach ($rows as $row) {
        unset($row['password']);
        $avatar = $row['avatar'] ?? ($row['photo_url'] ?? null);
        $row['avatarUrl'] = $avatar;
        $seen = $row['last_seen_at'] ?? $row['last_login_at'] ?? null;
        $row['lastVisitLabel'] = $seen
            ? (function ($dt) {
                $ts = strtotime($dt);
                if (!$ts) return 'desconhecido';
                $diff = time() - $ts;
                if ($diff < 3600) return floor(max($diff, 60) / 60) . ' min';
                if ($diff < 86400) return floor($diff / 3600) . ' h';
                return floor($diff / 86400) . ' dias';
            })($seen)
            : 'nunca';
        $users[] = $row;
    }

    $total = (int)$database->count('users', $where);

    jsonResponse(['success' => true, 'total' => $total, 'users' => $users]);
}

// Lookup by email — admin only (prevents public email enumeration / lists)
if (($path === '/users/by-email' && $method === 'GET') || (preg_match('#^/users/email/(.+)$#', $path, $matches) && $method === 'GET')) {
    $routeHandled = true;

    $currentUser = getCurrentUser($database);
    opstop_require_admin($currentUser);

    $email = $path === '/users/by-email'
        ? trim((string) ($queryParams['email'] ?? ''))
        : strtolower(trim(rawurldecode($matches[1] ?? '')));
    $email = strtolower($email);

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['error' => 'Email is required'], 400);
    }

    $user = $database->get('users', '*', ['email' => $email]);
    if (!$user) {
        jsonResponse(['error' => 'User not found'], 404);
    }

    jsonResponse(['success' => true, 'user' => opstop_user_payload($database, $user, true)]);
}

// Get user profile by ID
if (preg_match('#^/users/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'GET') {
    $routeHandled = true;

    $user = $database->get('users', '*', ['id' => $matches[1]]);
    if (!$user) {
        jsonResponse(['error' => 'User not found'], 404);
    }

    $includeEmail = false;
    $currentUser = getCurrentUser($database);
    if ($currentUser && ($currentUser['id'] === $user['id'] || $currentUser['role'] === 'admin')) {
        $includeEmail = true;
    }

    jsonResponse(['success' => true, 'user' => opstop_user_payload($database, $user, $includeEmail)]);
}

// Update user (admin dashboard)
if (preg_match('#^/users/([A-Za-z0-9_-]+)$#', $path, $matches) && in_array($method, ['PUT', 'PATCH'], true)) {
    $routeHandled = true;

    $currentUser = getCurrentUser($database);
    opstop_require_admin($currentUser);

    $target = $database->get('users', '*', ['id' => $matches[1]]);
    if (!$target) {
        jsonResponse(['error' => 'User not found'], 404);
    }

    // Owner / primary admin account cannot be demoted, banned, or have email strategy changed via API
    if (opstop_is_owner_account($target)) {
        if (isset($body['role']) && $body['role'] !== 'admin') {
            jsonResponse(['error' => 'A conta principal de administração não pode ser despromovida.'], 403);
        }
        if (!empty($body['is_banned'])) {
            jsonResponse(['error' => 'A conta principal de administração não pode ser banida.'], 403);
        }
        if (isset($body['email'])) {
            jsonResponse(['error' => 'O email de acesso da conta principal não pode ser alterado por esta API.'], 403);
        }
    }

    $updateData = [];
    if (isset($body['role'])) {
        if (!in_array($body['role'], ['user', 'moderator', 'admin'], true)) {
            jsonResponse(['error' => 'Invalid role'], 400);
        }
        $updateData['role'] = $body['role'];
    }
    if (isset($body['is_banned'])) {
        $updateData['is_banned'] = (int)(bool)$body['is_banned'];
        if (!$updateData['is_banned']) {
            $updateData['ban_reason'] = null;
        }
    }
    if (isset($body['ban_reason'])) {
        $updateData['ban_reason'] = $body['ban_reason'];
    }
    // Never allow email changes through admin user update
    unset($body['email']);
    if (isset($body['subscription_status'])) {
        if (!in_array($body['subscription_status'], ['free', 'plus', 'premium'], true)) {
            jsonResponse(['error' => 'Invalid subscription_status'], 400);
        }
        $updateData['subscription_status'] = $body['subscription_status'];
        if ($body['subscription_status'] === 'free') {
            $updateData['subscription_payment_status'] = 'none';
        } elseif (!isset($body['subscription_payment_status'])) {
            $updateData['subscription_payment_status'] = 'active';
        }
    }
    if (isset($body['subscription_payment_status'])) {
        $updateData['subscription_payment_status'] = $body['subscription_payment_status'];
    }
    if (isset($body['points'])) {
        $updateData['points'] = (int)$body['points'];
    }
    if (isset($body['level'])) {
        $updateData['level'] = (int)$body['level'];
    }
    foreach (['username', 'name', 'display_name', 'residence_district', 'city', 'concelho', 'vehicle_type', 'gender', 'age_bracket', 'subscription_notes'] as $field) {
        if (!array_key_exists($field, $body)) continue;
        if ($field === 'gender' && !in_array($body[$field], ['masculino', 'feminino', 'outro', 'prefer_not_to_say'], true)) continue;
        if ($field === 'age_bracket' && !in_array($body[$field], ['', '18-24', '25-34', '35-44', '45-54', '55-64', '65+', 'prefer_not_to_say'], true)) continue;
        if ($field === 'vehicle_type' && !in_array($body[$field], ['', 'ligeiro', 'motociclo', 'pesado', 'comercial', 'bicicleta', 'outro', 'nao_condutor'], true)) continue;
        if ($field === 'username') {
            $username = trim((string) $body['username']);
            if ($username === '') continue;
            $taken = $database->get('users', 'id', ['AND' => ['username' => $username, 'id[!]' => $matches[1]]]);
            if ($taken) {
                jsonResponse(['error' => 'Username already taken'], 409);
            }
            $updateData['username'] = $username;
            continue;
        }
        if (in_array($field, ['name', 'display_name'], true)) {
            $updateData[$field] = trim((string) $body[$field]);
            if ($field === 'name') {
                $updateData['display_name'] = $updateData['name'];
            }
            continue;
        }
        $updateData[$field] = is_string($body[$field]) ? substr(trim($body[$field]), 0, 255) : $body[$field];
    }

    if (empty($updateData)) {
        jsonResponse(['error' => 'No data to update'], 400);
    }

    $database->update('users', $updateData, ['id' => $matches[1]]);
    $updated = $database->get('users', '*', ['id' => $matches[1]]);

    jsonResponse(['success' => true, 'user' => opstop_user_payload($database, $updated, true)]);
}

// Delete (ban) user (admin dashboard)
if (preg_match('#^/users/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'DELETE') {
    $routeHandled = true;

    $currentUser = getCurrentUser($database);
    opstop_require_admin($currentUser);

    if ($matches[1] === $currentUser['id']) {
        jsonResponse(['error' => 'You cannot delete your own account'], 400);
    }

    $target = $database->get('users', '*', ['id' => $matches[1]]);
    if (!$target) {
        jsonResponse(['error' => 'User not found'], 404);
    }
    if (opstop_is_owner_account($target)) {
        jsonResponse(['error' => 'A conta principal de administração não pode ser removida.'], 403);
    }

    $database->update('users', [
        'is_banned' => 1,
        'ban_reason' => $body['reason'] ?? 'Removido pelo administrador'
    ], ['id' => $matches[1]]);

    jsonResponse(['success' => true, 'message' => 'User banned']);
}

// Delete own account (RGPD)
if ($path === '/users/me' && $method === 'DELETE') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => ['message' => 'Unauthorized', 'code' => 'UNAUTHORIZED']], 401);
    }
    if (opstop_is_owner_account($user)) {
        jsonResponse([
            'success' => false,
            'error' => [
                'message' => 'A conta principal de administração não pode ser eliminada por esta via.',
                'code' => 'OWNER_PROTECTED'
            ]
        ], 403);
    }
    $uid = $user['id'];
    try {
        $database->delete('chat_messages', ['sender_id' => $uid]);
    } catch (Throwable $e) {}
    try {
        $database->delete('users', ['id' => $uid]);
    } catch (Throwable $e) {
        // Soft-ban fallback if hard delete blocked by FKs
        $database->update('users', [
            'email' => 'deleted_' . $uid . '@invalid.local',
            'username' => 'deleted_' . substr($uid, 0, 12),
            'is_banned' => 1,
            'ban_reason' => 'Account deleted by user',
            'subscription_status' => 'free',
        ], ['id' => $uid]);
    }
    jsonResponse(['success' => true, 'message' => 'Conta eliminada.']);
}

// Password confirm disabled — magic link only
if ($path === '/users/me/password/confirm' || str_contains($path, '/users/me/google') || str_ends_with($path, '/google')) {
    $routeHandled = true;
    jsonResponse([
        'success' => false,
        'error' => [
            'message' => 'Passwords e Google foram desativados. Usa magic link.',
            'code' => 'PASSWORD_AUTH_DISABLED'
        ]
    ], 410);
}

// Confirm an email change (link sent by email)
if ($path === '/users/me/email/confirm' && $method === 'GET') {
    $routeHandled = true;

    $token = trim((string)($queryParams['token'] ?? ''));
    if ($token === '') {
        jsonResponse(['success' => false, 'error' => 'Link inválido ou expirado.'], 400);
    }

    $record = null;
    try {
        $record = $database->get('email_change_tokens', '*', ['token' => $token]);
    } catch (Throwable $e) {
        error_log('[EMAIL_CONFIRM] ' . $e->getMessage());
    }

    if (!$record) {
        jsonResponse(['success' => false, 'error' => 'Link inválido ou expirado.'], 400);
    }
    if ((int)($record['expires_at'] ?? 0) < time()) {
        jsonResponse(['success' => false, 'error' => 'Link expirado. Pede um novo.'], 400);
    }

    $newEmail = trim((string)$record['new_email']);
    if (!filter_var($newEmail, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['success' => false, 'error' => 'Email inválido.'], 400);
    }

    $existing = $database->get('users', 'id', ['email' => $newEmail]);
    if ($existing && $existing !== $record['user_id']) {
        jsonResponse(['success' => false, 'error' => 'Este email já está em uso.'], 409);
    }

    $target = $database->get('users', 'id', ['id' => $record['user_id']]);
    if (!$target) {
        jsonResponse(['success' => false, 'error' => 'Utilizador não encontrado.'], 400);
    }

    $database->update('users', ['email' => $newEmail], ['id' => $record['user_id']]);
    $database->delete('email_change_tokens', ['token' => $token]);

    jsonResponse(['success' => true, 'email' => $newEmail, 'message' => 'Email alterado com sucesso!']);
}
