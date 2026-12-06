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

if (!function_exists('opstop_create_magic_token')) {
function opstop_create_magic_token(string $email, string $username = '', bool $create = false, array $profile = []): string {
    $payload = [
        'typ' => 'magic',
        'email' => strtolower(trim($email)),
        'username' => trim($username),
        'create' => $create ? 1 : 0,
        'profile' => $profile,
        'iat' => time(),
        'exp' => time() + 900,
    ];
    return \Firebase\JWT\JWT::encode($payload, JWT_SECRET, JWT_ALGORITHM);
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
    $token = opstop_create_magic_token($email, $username, $create, $profile);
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

// Verify magic link → session JWT
if ($path === '/auth/magic-link/verify' && ($method === 'POST' || $method === 'GET')) {
    $routeHandled = true;

    $token = (string) ($body['token'] ?? '');
    $emailHint = strtolower(trim((string) ($body['email'] ?? '')));

    if ($token === '') {
        jsonResponse(['success' => false, 'error' => ['message' => 'Link inválido.', 'code' => 'INVALID_TOKEN']], 400);
    }

    $decoded = verifyToken($token);
    if (!$decoded || ($decoded['typ'] ?? '') !== 'magic') {
        jsonResponse(['success' => false, 'error' => ['message' => 'Link inválido ou expirado.', 'code' => 'INVALID_TOKEN']], 401);
    }

    $email = strtolower(trim((string) ($decoded['email'] ?? '')));
    if ($email === '' || ($emailHint !== '' && $emailHint !== $email)) {
        jsonResponse(['success' => false, 'error' => ['message' => 'Link inválido.', 'code' => 'INVALID_TOKEN']], 401);
    }

    $username = trim((string) ($decoded['username'] ?? ''));
    $create = !empty($decoded['create']);
    $profile = [];
    if (!empty($decoded['profile']) && is_array($decoded['profile'])) {
        $profile = $decoded['profile'];
    } elseif (!empty($decoded['profile']) && is_object($decoded['profile'])) {
        $profile = (array) $decoded['profile'];
    }
    $user = opstop_ensure_user_for_magic($database, $email, $username, $create, $profile);
    if (!$user) {
        $msg = $create
            ? 'Não foi possível criar a conta. Tenta novamente.'
            : 'Conta não encontrada. Regista-te e confirma o link no email.';
        jsonResponse(['success' => false, 'error' => ['message' => $msg, 'code' => 'USER_ERROR']], $create ? 500 : 404);
    }

    opstop_record_login($database, $user);
    $user = $database->get('users', '*', ['id' => $user['id']]) ?: $user;

    $jwtToken = generateToken($user['id'], $user['email'], $user['role'] ?? 'user');
    unset($user['password']);
    $user = opstop_auth_with_avatar($user);
    if (isset($user['favoriteDistricts'])) {
        $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
    }

    jsonResponse([
        'success' => true,
        'token' => $jwtToken,
        'user' => $user,
        'expiresIn' => JWT_EXPIRATION,
    ]);
}

// Logout (optional - for token invalidation on frontend)
if ($path === '/auth/logout' && $method === 'POST') {
    $routeHandled = true;
    
    // Token invalidation would typically be handled by the frontend
    // Just removing the token from localStorage
    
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
