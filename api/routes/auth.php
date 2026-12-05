<?php
if (!function_exists('opstop_auth_with_avatar')) {
function opstop_auth_with_avatar($user) {
    $avatar = $user['avatar'] ?? ($user['photo_url'] ?? null);
    $user['avatar'] = $avatar;
    $user['avatarUrl'] = $avatar;
    return $user;
}
}

// Alias used by the live frontend
if ($path === '/auth/forgot-password') {
    $path = '/auth/password/reset-request';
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
    
    jsonResponse([
        'success' => true,
        'authenticated' => true,
        'user' => $user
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
if (!function_exists('opstop_create_magic_token')) {
function opstop_create_magic_token(string $email, string $username = '', bool $create = false): string {
    $payload = [
        'typ' => 'magic',
        'email' => strtolower(trim($email)),
        'username' => trim($username),
        'create' => $create ? 1 : 0,
        'iat' => time(),
        'exp' => time() + 900,
    ];
    return \Firebase\JWT\JWT::encode($payload, JWT_SECRET, JWT_ALGORITHM);
}
}

if (!function_exists('opstop_ensure_user_for_magic')) {
function opstop_ensure_user_for_magic($database, string $email, string $username = '', bool $create = false) {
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

    $database->insert('users', [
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
        'concelho' => '',
        'residence_district' => '',
        'discovery_source' => '',
        'terms_accepted_at' => date('Y-m-d H:i:s.v'),
    ]);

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
    if ($create && $existing) {
        // Existing account — still send login magic link
        $create = false;
    }
    if (!$create && !$existing) {
        // Auto-create on first magic link so zero-password signup works from "Entrar"
        $create = true;
    }

    if ($create && $username === '') {
        $username = explode('@', $email)[0] ?? 'user';
    }

    $token = opstop_create_magic_token($email, $username, $create);
    $magicLinkUrl = rtrim(FRONTEND_URL, '/') . '/auth/magic-link?token=' . urlencode($token) . '&email=' . urlencode($email);

    $emailSent = sendMagicLinkEmail($email, $magicLinkUrl);
    if ($emailSent) {
        error_log('[MAGIC_LINK_SENT] email=' . $email);
    } else {
        error_log('[MAGIC_LINK_FAILED] email=' . $email . ' link_logged_for_ops');
        error_log('[MAGIC_LINK_LOG] ' . $magicLinkUrl);
    }

    jsonResponse([
        'success' => true,
        'message' => 'Se o email for válido, enviámos um link de acesso. Verifica a caixa de entrada.'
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
    $user = opstop_ensure_user_for_magic($database, $email, $username, true);
    if (!$user) {
        jsonResponse(['success' => false, 'error' => ['message' => 'Não foi possível criar a sessão.', 'code' => 'USER_ERROR']], 500);
    }

    $jwtToken = generateToken($user['id'], $user['email'], $user['role'] ?? 'user');
    unset($user['password']);
    $user = opstop_auth_with_avatar($user);
    if (isset($user['favoriteDistricts'])) {
        $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
    }

    jsonResponse([
        'success' => true,
        'token' => $jwtToken,
        'user' => $user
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

// Change password
if ($path === '/auth/password/change' && $method === 'POST') {
    $routeHandled = true;
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $currentPassword = $body['currentPassword'] ?? '';
    $newPassword = $body['newPassword'] ?? '';
    
    if (empty($currentPassword) || empty($newPassword)) {
        jsonResponse(['error' => 'Current password and new password are required'], 400);
    }
    
    if (!password_verify($currentPassword, $user['password'])) {
        jsonResponse(['error' => 'Current password is incorrect'], 401);
    }
    
    if (strlen($newPassword) < 6) {
        jsonResponse(['error' => 'New password must be at least 6 characters'], 400);
    }
    
    $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
    $database->update('users', ['password' => $hashedPassword], ['id' => $user['id']]);
    
    jsonResponse(['success' => true, 'message' => 'Password updated successfully']);
}

// Request password reset
if ($path === '/auth/password/reset-request' && $method === 'POST') {
    $routeHandled = true;
    
    $email = $body['email'] ?? '';
    
    if (empty($email)) {
        jsonResponse(['error' => 'Email is required'], 400);
    }
    
    $user = $database->get('users', '*', ['email' => $email]);
    if (!$user) {
        // For security, don't reveal if user exists
        jsonResponse([
            'success' => true,
            'message' => 'Se a conta existe, foi enviado um link para resetar a password'
        ]);
    }
    
    // Generate reset token (valid for 1 hour)
    $token = bin2hex(random_bytes(32));
    $expiresAt = time() + 3600; // 1 hour
    $tokenId = generateUuid();
    
    // Try to store in password_resets table
    try {
        $database->insert('password_resets', [
            'id' => $tokenId,
            'email' => $email,
            'token' => $token,
            'expires_at' => $expiresAt
        ]);
    } catch (Exception $e) {
        error_log("[PASSWORD_RESET_WARNING] Could not store token in DB: " . $e->getMessage());
    }
    
    $resetLink = FRONTEND_URL . '/auth/password-reset?token=' . urlencode($token) . '&email=' . urlencode($email);
    
    // Send email with reset link
    if (!empty(SMTP_HOST) && !empty(SMTP_USER)) {
        $emailSent = sendPasswordResetEmail($email, $resetLink);
        if ($emailSent) {
            error_log("[PASSWORD_RESET_SENT] Email sent to {$email}");
        } else {
            error_log("[PASSWORD_RESET_FAILED] Failed to send email to {$email}");
        }
    } else {
        error_log("[PASSWORD_RESET_LOG] Link for testing: {$resetLink}");
    }
    
    jsonResponse([
        'success' => true,
        'message' => 'Se a conta existe, foi enviado um link para resetar a password'
    ]);
}

// Reset password with token
if ($path === '/auth/password/reset' && $method === 'POST') {
    $routeHandled = true;
    
    $email = $body['email'] ?? '';
    $token = $body['token'] ?? '';
    $newPassword = $body['newPassword'] ?? '';
    
    if (empty($email) || empty($token) || empty($newPassword)) {
        jsonResponse(['error' => 'Email, token and new password are required'], 400);
    }
    
    $user = $database->get('users', '*', ['email' => $email]);
    if (!$user) {
        jsonResponse(['error' => 'Invalid email or token'], 401);
    }
    
    // Get reset data from password_resets table
    $resetRecord = null;
    try {
        $resetRecord = $database->get('password_resets', '*', ['email' => $email, 'token' => $token]);
    } catch (Exception $e) {
        error_log("[PASSWORD_RESET_VERIFY_ERROR] " . $e->getMessage());
    }
    
    if (!$resetRecord) {
        jsonResponse(['error' => 'Invalid token'], 401);
    }
    
    $expiresAt = $resetRecord['expires_at'] ?? 0;
    if (time() > $expiresAt) {
        jsonResponse(['error' => 'Reset link has expired'], 401);
    }
    
    if (strlen($newPassword) < 6) {
        jsonResponse(['error' => 'New password must be at least 6 characters'], 400);
    }
    
    $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
    
    try {
        $database->update('users', [
            'password' => $hashedPassword
        ], ['id' => $user['id']]);
        
        // Delete the used token
        $database->delete('password_resets', ['email' => $email, 'token' => $token]);
    } catch (Exception $e) {
        error_log("[PASSWORD_RESET_UPDATE_ERROR] " . $e->getMessage());
        jsonResponse(['error' => 'Failed to reset password'], 500);
    }
    
    jsonResponse([
        'success' => true,
        'message' => 'Password reset successfully'
    ]);
}
