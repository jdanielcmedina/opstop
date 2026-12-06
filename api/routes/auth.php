<?php
if (!function_exists('opstop_auth_with_avatar')) {
function opstop_auth_with_avatar($user) {
    $avatar = $user['avatar'] ?? ($user['photo_url'] ?? null);
    $user['avatar'] = $avatar;
    $user['avatarUrl'] = $avatar;
    return $user;
}
}

// Auth routes

// Check authentication status
if ($path === '/auth/check' && $method === 'GET') {
    $routeHandled = true;
    
    $user = getCurrentUser($database);
    
    if (!$user) {
        jsonResponse([
            'success' => true,
            'authenticated' => false
        ]);
    }
    
    // Remove password from response
    unset($user['password']);
    $user = opstop_auth_with_avatar($user);
    
    // Parse JSON fields
    if (isset($user['favoriteDistricts'])) {
        $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
    }
    
    $freshToken = generateToken($user['id'], $user['email'], $user['role'] ?? 'user');
    opstop_set_session_cookie($freshToken);
    jsonResponse([
        'success' => true,
        'authenticated' => true,
        'user' => $user,
        'token' => $freshToken,
        'expiresIn' => JWT_EXPIRATION,
    ]);
}

// Password auth disabled — magic link only
if (($path === '/auth/register' || $path === '/auth/login') && $method === 'POST') {
    $routeHandled = true;
    jsonResponse([
        'success' => false,
        'error' => [
            'message' => 'A OPSTOP usa apenas magic link. Pede um link por email.',
            'code' => 'PASSWORD_AUTH_DISABLED'
        ]
    ], 410);
}

// Normalize magic-link aliases used by the frontend
if ($path === '/auth/magic-link' && $method === 'POST') {
    $path = '/auth/magic-link/request';
}
if ($path === '/auth/verify-magic-link' && $method === 'GET') {
    $path = '/auth/magic-link/verify';
    $body = array_merge($body ?? [], [
        'token' => $_GET['token'] ?? '',
        'email' => $_GET['email'] ?? '',
    ]);
}

/**
 * Build a short-lived signed magic-link JWT (no DB table required).
 */
if (!function_exists('opstop_profile_from_body')) {
function opstop_profile_from_body(array $body): array {
    $gender = strtolower(trim((string) ($body['gender'] ?? '')));
    $allowedGender = ['masculino', 'feminino', 'outro', 'prefer_not_to_say'];
    if (!in_array($gender, $allowedGender, true)) {
        $gender = 'prefer_not_to_say';
    }
    $age = trim((string) ($body['age_bracket'] ?? $body['ageBracket'] ?? ''));
    $allowedAge = ['', '18-24', '25-34', '35-44', '45-54', '55-64', '65+', 'prefer_not_to_say'];
    if (!in_array($age, $allowedAge, true)) {
        $age = '';
    }
    $vehicle = strtolower(trim((string) ($body['vehicle_type'] ?? $body['vehicleType'] ?? '')));
    $allowedVehicle = ['', 'ligeiro', 'motociclo', 'pesado', 'comercial', 'bicicleta', 'outro', 'nao_condutor'];
    if (!in_array($vehicle, $allowedVehicle, true)) {
        $vehicle = '';
    }
    return [
        'gender' => $gender,
        'age_bracket' => $age,
        'vehicle_type' => $vehicle,
        'residence_district' => substr(trim((string) ($body['residence_district'] ?? $body['district'] ?? '')), 0, 128),
        'city' => substr(trim((string) ($body['city'] ?? '')), 0, 128),
        'concelho' => substr(trim((string) ($body['concelho'] ?? '')), 0, 128),
    ];
}
}

if (!function_exists('opstop_ensure_magic_tables')) {
function opstop_ensure_magic_tables($database): void {
    static $ready = false;
    if ($ready) {
        return;
    }
    try {
        $pdo = $database->pdo;
        $pdo->exec("CREATE TABLE IF NOT EXISTS magic_link_tokens (
            id VARCHAR(36) PRIMARY KEY,
            email VARCHAR(255) NOT NULL,
            token VARCHAR(64) NOT NULL,
            username VARCHAR(128) NOT NULL DEFAULT '',
            create_account TINYINT(1) NOT NULL DEFAULT 0,
            profile_json MEDIUMTEXT NULL,
            expires_at BIGINT NOT NULL,
            used_at BIGINT NULL,
            created_at DATETIME NOT NULL,
            UNIQUE KEY uq_magic_token (token),
            KEY idx_magic_email (email),
            KEY idx_magic_expires (expires_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        $pdo->exec("CREATE TABLE IF NOT EXISTS auth_handoff_codes (
            id VARCHAR(36) PRIMARY KEY,
            code VARCHAR(64) NOT NULL,
            user_id VARCHAR(128) NOT NULL,
            session_token TEXT NOT NULL,
            expires_at BIGINT NOT NULL,
            used_at BIGINT NULL,
            created_at DATETIME NOT NULL,
            UNIQUE KEY uq_handoff_code (code),
            KEY idx_handoff_expires (expires_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        $ready = true;
    } catch (Throwable $e) {
        error_log('[MAGIC_TABLES] ' . $e->getMessage());
    }
}
}

if (!function_exists('opstop_create_magic_token')) {
function opstop_create_magic_token($database, string $email, string $username = '', bool $create = false, array $profile = []): string {
    opstop_ensure_magic_tables($database);
    $token = bin2hex(random_bytes(24)); // short opaque — safe for email clients / Gmail
    $now = time();
    $database->insert('magic_link_tokens', [
        'id' => generateUuid(),
        'email' => strtolower(trim($email)),
        'token' => $token,
        'username' => trim($username),
        'create_account' => $create ? 1 : 0,
        'profile_json' => $profile ? json_encode($profile, JSON_UNESCAPED_UNICODE) : null,
        'expires_at' => $now + 900,
        'used_at' => null,
        'created_at' => (new DateTimeImmutable('now'))->format('Y-m-d H:i:s'),
    ]);
    return $token;
}
}

if (!function_exists('opstop_resolve_magic_token')) {
function opstop_resolve_magic_token($database, string $token): ?array {
    $token = trim($token);
    if ($token === '') {
        return null;
    }

    // Legacy JWT magic links (emails already sent)
    if (substr_count($token, '.') === 2) {
        $decoded = verifyToken($token);
        if (!$decoded || ($decoded['typ'] ?? '') !== 'magic') {
            return null;
        }
        $profile = [];
        if (!empty($decoded['profile']) && is_array($decoded['profile'])) {
            $profile = $decoded['profile'];
        } elseif (!empty($decoded['profile']) && is_object($decoded['profile'])) {
            $profile = (array) $decoded['profile'];
        }
        return [
            'email' => strtolower(trim((string) ($decoded['email'] ?? ''))),
            'username' => trim((string) ($decoded['username'] ?? '')),
            'create' => !empty($decoded['create']),
            'profile' => $profile,
            'legacy' => true,
            'row' => null,
        ];
    }

    opstop_ensure_magic_tables($database);
    $row = $database->get('magic_link_tokens', '*', ['token' => $token]);
    if (!$row) {
        return null;
    }
    $now = time();
    if ((int) ($row['expires_at'] ?? 0) < $now) {
        return null;
    }
    // Allow a short reuse window so Gmail prefetch / double-open does not kill the real click
    $usedAt = isset($row['used_at']) && $row['used_at'] !== null ? (int) $row['used_at'] : 0;
    if ($usedAt > 0 && ($now - $usedAt) > 300) {
        return null;
    }
    $profile = [];
    if (!empty($row['profile_json'])) {
        $decodedProfile = json_decode((string) $row['profile_json'], true);
        if (is_array($decodedProfile)) {
            $profile = $decodedProfile;
        }
    }
    return [
        'email' => strtolower(trim((string) ($row['email'] ?? ''))),
        'username' => trim((string) ($row['username'] ?? '')),
        'create' => !empty($row['create_account']),
        'profile' => $profile,
        'legacy' => false,
        'row' => $row,
    ];
}
}

if (!function_exists('opstop_mark_magic_used')) {
function opstop_mark_magic_used($database, ?array $row): void {
    if (!$row || empty($row['id'])) {
        return;
    }
    if (!empty($row['used_at'])) {
        return;
    }
    try {
        $database->update('magic_link_tokens', ['used_at' => time()], ['id' => $row['id']]);
    } catch (Throwable $e) {
        error_log('[MAGIC_USED] ' . $e->getMessage());
    }
}
}

if (!function_exists('opstop_create_handoff_code')) {
function opstop_create_handoff_code($database, string $userId, string $sessionToken): string {
    opstop_ensure_magic_tables($database);
    $code = bin2hex(random_bytes(16));
    $database->insert('auth_handoff_codes', [
        'id' => generateUuid(),
        'code' => $code,
        'user_id' => $userId,
        'session_token' => $sessionToken,
        'expires_at' => time() + 600,
        'used_at' => null,
        'created_at' => (new DateTimeImmutable('now'))->format('Y-m-d H:i:s'),
    ]);
    return $code;
}
}

if (!function_exists('opstop_ensure_user_for_magic')) {
function opstop_ensure_user_for_magic($database, string $email, string $username = '', bool $create = false, array $profile = []) {
    $email = strtolower(trim($email));
    $user = $database->get('users', '*', ['email' => $email]);
    if ($user) {
        return $user;
    }
    if (!$create) {
        return null;
    }

    $userId = generateUuid();
    $base = $username !== '' ? preg_replace('/[^a-zA-Z0-9_]/', '', $username) : '';
    if ($base === '') {
        $base = preg_replace('/[^a-zA-Z0-9_]/', '', explode('@', $email)[0] ?? 'user');
    }
    if ($base === '') {
        $base = 'user';
    }
    $candidate = strtolower(substr($base, 0, 24));
    $suffix = 0;
    while ($database->get('users', 'id', ['username' => $candidate])) {
        $suffix++;
        $candidate = strtolower(substr($base, 0, 20)) . $suffix;
    }

    $row = [
        'id' => $userId,
        'email' => $email,
        'username' => $candidate,
        'name' => $candidate,
        'display_name' => $candidate,
        'password' => null,
        'role' => 'user',
        'points' => 0,
        'level' => 1,
        'subscription_status' => 'free',
        'concelho' => $profile['concelho'] ?? '',
        'residence_district' => $profile['residence_district'] ?? '',
        'city' => $profile['city'] ?? '',
        'vehicle_type' => $profile['vehicle_type'] ?? '',
        'gender' => $profile['gender'] ?? 'prefer_not_to_say',
        'age_bracket' => $profile['age_bracket'] ?? '',
        'discovery_source' => '',
        'terms_accepted_at' => (new DateTimeImmutable('now'))->format('Y-m-d H:i:s.v'),
        'terms_accepted_ip' => function_exists('opstop_client_ip') ? opstop_client_ip() : null,
    ];
    $database->insert('users', $row);

    return $database->get('users', '*', ['id' => $userId]);
}
}

// Request magic link (login or register)
if ($path === '/auth/magic-link/request' && $method === 'POST') {
    $routeHandled = true;

    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $username = trim((string) ($body['username'] ?? ''));
    $mode = strtolower(trim((string) ($body['mode'] ?? 'login')));
    $create = in_array($mode, ['register', 'signup', 'create'], true) || !empty($body['create']);

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['success' => false, 'error' => ['message' => 'Introduz um email válido.', 'code' => 'VALIDATION_ERROR']], 400);
    }

    $existing = $database->get('users', 'id', ['email' => $email]);

    if ($create) {
        // Register: account is only created when the magic link is confirmed
        if ($existing) {
            jsonResponse([
                'success' => false,
                'error' => [
                    'message' => 'Já existe uma conta com este email. Usa Entrar para receber o link.',
                    'code' => 'EMAIL_EXISTS'
                ]
            ], 409);
        }
        if ($username === '') {
            $username = explode('@', $email)[0] ?? 'user';
        }
    } else {
        // Login: only for existing accounts — never auto-create
        if (!$existing) {
            jsonResponse([
                'success' => false,
                'error' => [
                    'message' => 'Não existe conta com este email. Regista-te e confirma o link no email.',
                    'code' => 'USER_NOT_FOUND'
                ]
            ], 404);
        }
        $create = false;
    }

    $profile = $create ? opstop_profile_from_body($body) : [];
    $token = opstop_create_magic_token($database, $email, $username, $create, $profile);
    // Same-origin SPA path so installed PWAs (Android) can capture the link into standalone.
    $magicLinkUrl = rtrim(FRONTEND_URL, '/') . '/auth/magic-link?token=' . urlencode($token) . '&email=' . urlencode($email);

    $emailSent = sendMagicLinkEmail($email, $magicLinkUrl);
    if ($emailSent) {
        error_log('[MAGIC_LINK_SENT] email=' . $email . ' create=' . ($create ? '1' : '0'));
    } else {
        error_log('[MAGIC_LINK_FAILED] email=' . $email . ' link_logged_for_ops');
        error_log('[MAGIC_LINK_LOG] ' . $magicLinkUrl);
    }

    $msg = $create
        ? 'Enviámos um link de confirmação. Abre o email e confirma para ativares a conta.'
        : 'Se o email for válido, enviámos um link de acesso. Verifica a caixa de entrada.';

    jsonResponse([
        'success' => true,
        'message' => $msg,
        'requiresConfirmation' => (bool) $create,
    ]);
}

// Click redirect (email clients / bots): never consumes the token — SPA POST does.
if ($path === '/auth/magic-link/click' && $method === 'GET') {
    $routeHandled = true;
    $token = trim((string) ($_GET['token'] ?? ''));
    $email = strtolower(trim((string) ($_GET['email'] ?? '')));
    $dest = rtrim(FRONTEND_URL, '/') . '/auth/magic-link?token=' . urlencode($token);
    if ($email !== '') {
        $dest .= '&email=' . urlencode($email);
    }
    header('Location: ' . $dest, true, 302);
    exit;
}

// Verify magic link → long-lived session JWT (+ cookie + handoff for PWA)
if ($path === '/auth/magic-link/verify' && ($method === 'POST' || $method === 'GET')) {
    $routeHandled = true;

    $token = (string) ($body['token'] ?? ($_GET['token'] ?? ''));
    $emailHint = strtolower(trim((string) ($body['email'] ?? ($_GET['email'] ?? ''))));

    if ($token === '') {
        jsonResponse(['success' => false, 'error' => ['message' => 'Link inválido.', 'code' => 'INVALID_TOKEN']], 400);
    }

    $resolved = opstop_resolve_magic_token($database, $token);
    if (!$resolved || ($resolved['email'] ?? '') === '') {
        jsonResponse(['success' => false, 'error' => ['message' => 'Link inválido ou expirado. Pede um novo link.', 'code' => 'INVALID_TOKEN']], 401);
    }

    $email = $resolved['email'];
    if ($emailHint !== '' && $emailHint !== $email) {
        jsonResponse(['success' => false, 'error' => ['message' => 'Link inválido.', 'code' => 'INVALID_TOKEN']], 401);
    }

    $username = $resolved['username'];
    $create = !empty($resolved['create']);
    $profile = $resolved['profile'] ?? [];
    $user = opstop_ensure_user_for_magic($database, $email, $username, $create, $profile);
    if (!$user) {
        $msg = $create
            ? 'Não foi possível criar a conta. Tenta novamente.'
            : 'Conta não encontrada. Regista-te e confirma o link no email.';
        jsonResponse(['success' => false, 'error' => ['message' => $msg, 'code' => 'USER_ERROR']], $create ? 500 : 404);
    }

    opstop_mark_magic_used($database, $resolved['row'] ?? null);
    opstop_record_login($database, $user);
    $user = $database->get('users', '*', ['id' => $user['id']]) ?: $user;

    $jwtToken = generateToken($user['id'], $user['email'], $user['role'] ?? 'user');
    opstop_set_session_cookie($jwtToken);
    $handoff = opstop_create_handoff_code($database, $user['id'], $jwtToken);

    unset($user['password']);
    $user = opstop_auth_with_avatar($user);
    if (isset($user['favoriteDistricts'])) {
        $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
    }

    jsonResponse([
        'success' => true,
        'token' => $jwtToken,
        'handoff' => $handoff,
        'user' => $user,
        'expiresIn' => JWT_EXPIRATION,
    ]);
}

// Exchange one-time handoff code → session (PWA / second context)
if ($path === '/auth/handoff' && $method === 'POST') {
    $routeHandled = true;
    opstop_ensure_magic_tables($database);
    $code = trim((string) ($body['code'] ?? ''));
    if ($code === '') {
        jsonResponse(['success' => false, 'error' => ['message' => 'Código em falta.', 'code' => 'INVALID_HANDOFF']], 400);
    }
    $row = $database->get('auth_handoff_codes', '*', ['code' => $code]);
    $now = time();
    if (!$row || (int) ($row['expires_at'] ?? 0) < $now) {
        jsonResponse(['success' => false, 'error' => ['message' => 'Código expirado. Pede um novo magic link.', 'code' => 'INVALID_HANDOFF']], 401);
    }
    $usedAt = isset($row['used_at']) && $row['used_at'] !== null ? (int) $row['used_at'] : 0;
    // Grace window: same code can be exchanged a few times within 2 minutes (browser + PWA)
    if ($usedAt > 0 && ($now - $usedAt) > 120) {
        jsonResponse(['success' => false, 'error' => ['message' => 'Código já utilizado. Pede um novo magic link.', 'code' => 'INVALID_HANDOFF']], 401);
    }
    if ($usedAt === 0) {
        try {
            $database->update('auth_handoff_codes', ['used_at' => $now], ['id' => $row['id']]);
        } catch (Throwable $e) {
            // ignore
        }
    }

    $jwtToken = (string) ($row['session_token'] ?? '');
    $payload = verifyToken($jwtToken);
    if (!$payload || empty($payload['userId'])) {
        jsonResponse(['success' => false, 'error' => ['message' => 'Sessão inválida.', 'code' => 'INVALID_HANDOFF']], 401);
    }
    $user = $database->get('users', '*', ['id' => $payload['userId']]);
    if (!$user || !empty($user['is_banned'])) {
        jsonResponse(['success' => false, 'error' => ['message' => 'Sessão inválida.', 'code' => 'INVALID_HANDOFF']], 401);
    }

    // Refresh keep-alive token on handoff
    $fresh = generateToken($user['id'], $user['email'], $user['role'] ?? 'user');
    opstop_set_session_cookie($fresh);
    unset($user['password']);
    $user = opstop_auth_with_avatar($user);
    if (isset($user['favoriteDistricts'])) {
        $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
    }

    jsonResponse([
        'success' => true,
        'token' => $fresh,
        'user' => $user,
        'expiresIn' => JWT_EXPIRATION,
    ]);
}

// Logout (optional - for token invalidation on frontend)
if ($path === '/auth/logout' && $method === 'POST') {
    $routeHandled = true;
    opstop_clear_session_cookie();
    jsonResponse([
        'success' => true,
        'message' => 'Logged out successfully'
    ]);
}

// Password endpoints removed — magic link only
if (
    $path === '/auth/password/change'
    || $path === '/auth/password/reset-request'
    || $path === '/auth/password/reset'
    || $path === '/auth/forgot-password'
) {
    $routeHandled = true;
    jsonResponse([
        'success' => false,
        'error' => [
            'message' => 'A OPSTOP não usa passwords. Pede um magic link por email.',
            'code' => 'PASSWORD_AUTH_DISABLED'
        ]
    ], 410);
}

// Google OAuth removed
if (
    str_starts_with($path, '/auth/google')
) {
    $routeHandled = true;
    jsonResponse([
        'success' => false,
        'error' => [
            'message' => 'A associação com Google foi desativada. Usa magic link.',
            'code' => 'GOOGLE_AUTH_DISABLED'
        ]
    ], 410);
}
