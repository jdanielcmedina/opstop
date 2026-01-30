<?php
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

// Register
if ($path === '/auth/register' && $method === 'POST') {
    $routeHandled = true;
    
    $email = $body['email'] ?? '';
    $username = $body['username'] ?? '';
    $password = $body['password'] ?? '';
    $name = $body['name'] ?? '';
    
    if (empty($email) || empty($username) || empty($password)) {
        jsonResponse(['error' => 'Email, username and password are required'], 400);
    }
    
    // Check if user exists
    $existing = $database->get('users', 'id', ['email' => $email]);
    if ($existing) {
        jsonResponse(['error' => 'User already exists'], 409);
    }
    
    $userId = generateUuid();
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    $database->insert('users', [
        'id' => $userId,
        'email' => $email,
        'username' => $username,
        'name' => $name,
        'password' => $hashedPassword,
        'role' => 'user',
        'points' => 0,
        'level' => 'novato',
        'subscriptionPlan' => 'free',
        'isAuthorityAgent' => false,
        'reputation' => 0
    ]);
    
    $token = generateToken($userId, $email, 'user');
    jsonResponse([
        'success' => true,
        'token' => $token,
        'user' => [
            'id' => $userId,
            'email' => $email,
            'username' => $username,
            'name' => $name,
            'role' => 'user'
        ]
    ], 201);
}

// Login
if ($path === '/auth/login' && $method === 'POST') {
    $routeHandled = true;
    
    $email = $body['email'] ?? '';
    $password = $body['password'] ?? '';
    
    if (empty($email) || empty($password)) {
        jsonResponse(['error' => 'Email and password are required'], 400);
    }
    
    $user = $database->get('users', '*', ['email' => $email]);
    if (!$user || !password_verify($password, $user['password'])) {
        jsonResponse(['error' => 'Invalid credentials'], 401);
    }
    
    $token = generateToken($user['id'], $user['email'], $user['role']);
    
    // Remove password from response
    unset($user['password']);
    
    // Parse JSON fields
    if (isset($user['favoriteDistricts'])) {
        $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
    }
    
    jsonResponse([
        'success' => true,
        'token' => $token,
        'user' => $user
    ]);
}

// Google OAuth - Get auth URL
if ($path === '/auth/google' && $method === 'GET') {
    $routeHandled = true;
    
    if (empty(GOOGLE_CLIENT_ID)) {
        jsonResponse(['error' => 'Google OAuth não configurado'], 500);
    }
    
    // Generate state token for CSRF protection
    $state = bin2hex(random_bytes(16));
    
    $redirectUri = BACKEND_URL . API_PREFIX . '/auth/google/callback';
    $scope = 'openid email profile';
    $authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
        'client_id' => GOOGLE_CLIENT_ID,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => $scope,
        'state' => $state,
        'access_type' => 'offline',
        'prompt' => 'consent'
    ]);
    
    jsonResponse([
        'success' => true,
        'authUrl' => $authUrl,
        'state' => $state
    ]);
}

// Google OAuth Callback
if ($path === '/auth/google/callback' && $method === 'GET') {
    $routeHandled = true;
    
    $code = $queryParams['code'] ?? '';
    $state = $queryParams['state'] ?? '';
    
    if (empty($code)) {
        header("Location: " . FRONTEND_URL . "/login?error=google_auth_failed");
        exit;
    }
    
    if (empty(GOOGLE_CLIENT_ID) || empty(GOOGLE_CLIENT_SECRET)) {
        header("Location: " . FRONTEND_URL . "/login?error=google_not_configured");
        exit;
    }
    
    // Exchange code for tokens
    $tokenResponse = file_get_contents('https://oauth2.googleapis.com/token', false, stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => 'Content-Type: application/x-www-form-urlencoded',
            'content' => http_build_query([
                'code' => $code,
                'client_id' => GOOGLE_CLIENT_ID,
                'client_secret' => GOOGLE_CLIENT_SECRET,
                'redirect_uri' => BACKEND_URL . API_PREFIX . '/auth/google/callback',
                'grant_type' => 'authorization_code'
            ])
        ]
    ]));
    
    if (!$tokenResponse) {
        header("Location: " . FRONTEND_URL . "/login?error=token_exchange_failed");
        exit;
    }
    
    $tokens = json_decode($tokenResponse, true);
    if (!isset($tokens['access_token'])) {
        header("Location: " . FRONTEND_URL . "/login?error=token_exchange_failed");
        exit;
    }
    
    // Get user info from Google
    $userInfoResponse = file_get_contents('https://www.googleapis.com/oauth2/v2/userinfo', false, stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => 'Authorization: Bearer ' . $tokens['access_token']
        ]
    ]));
    
    if (!$userInfoResponse) {
        header("Location: " . FRONTEND_URL . "/login?error=user_info_failed");
        exit;
    }
    
    $googleUser = json_decode($userInfoResponse, true);
    $googleId = $googleUser['id'] ?? '';
    $email = $googleUser['email'] ?? '';
    $name = $googleUser['name'] ?? '';
    $picture = $googleUser['picture'] ?? '';
    
    if (empty($email)) {
        header("Location: " . FRONTEND_URL . "/login?error=no_email");
        exit;
    }
    
    // Check if user exists by email
    $user = $database->get('users', '*', ['email' => $email]);
    
    if ($user) {
        // Update googleid if not set
        if (empty($user['googleid'])) {
            $database->update('users', ['googleid' => $googleId], ['id' => $user['id']]);
        }
        
        // Update avatar if empty
        if (empty($user['avatar']) && !empty($picture)) {
            $database->update('users', ['avatar' => $picture], ['id' => $user['id']]);
        }
    } else {
        // Create new user
        $userId = generateUuid();
        $username = strtolower(str_replace(' ', '', $name)) . '_' . substr($googleId, 0, 8);
        
        // Ensure username is unique
        $existingUsername = $database->get('users', 'id', ['username' => $username]);
        if ($existingUsername) {
            $username = $username . '_' . substr($googleId, 0, 4);
        }
        
        $database->insert('users', [
            'id' => $userId,
            'email' => $email,
            'username' => $username,
            'name' => $name,
            'avatar' => $picture,
            'googleid' => $googleId,
            'role' => 'user',
            'points' => 0,
            'level' => 'novato',
            'subscriptionPlan' => 'free',
            'isAuthorityAgent' => false,
            'reputation' => 0
        ]);
        
        $user = $database->get('users', '*', ['id' => $userId]);
    }
    
    // Generate token and redirect
    $token = generateToken($user['id'], $user['email'], $user['role']);
    header("Location: " . FRONTEND_URL . "/auth/callback?token=" . urlencode($token) . "&userId=" . urlencode($user['id']));
    exit;
}

// Link Google account
if ($path === '/auth/google/link' && $method === 'POST') {
    $routeHandled = true;
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $code = $body['code'] ?? '';
    
    if (empty($code)) {
        jsonResponse(['error' => 'Código de autorização não fornecido'], 400);
    }
    
    if (empty(GOOGLE_CLIENT_ID) || empty(GOOGLE_CLIENT_SECRET)) {
        jsonResponse(['error' => 'Google OAuth não configurado'], 500);
    }
    
    // Exchange code for tokens
    $tokenResponse = file_get_contents('https://oauth2.googleapis.com/token', false, stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => 'Content-Type: application/x-www-form-urlencoded',
            'content' => http_build_query([
                'code' => $code,
                'client_id' => GOOGLE_CLIENT_ID,
                'client_secret' => GOOGLE_CLIENT_SECRET,
                'redirect_uri' => BACKEND_URL . API_PREFIX . '/auth/google/link',
                'grant_type' => 'authorization_code'
            ])
        ]
    ]));
    
    if (!$tokenResponse) {
        jsonResponse(['error' => 'Erro ao validar código Google'], 400);
    }
    
    $tokens = json_decode($tokenResponse, true);
    if (!isset($tokens['access_token'])) {
        jsonResponse(['error' => 'Erro ao validar código Google'], 400);
    }
    
    // Get user info from Google
    $userInfoResponse = file_get_contents('https://www.googleapis.com/oauth2/v2/userinfo', false, stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => 'Authorization: Bearer ' . $tokens['access_token']
        ]
    ]));
    
    if (!$userInfoResponse) {
        jsonResponse(['error' => 'Erro ao obter informações do Google'], 400);
    }
    
    $googleUser = json_decode($userInfoResponse, true);
    $googleId = $googleUser['id'] ?? '';
    $googleEmail = $googleUser['email'] ?? '';
    
    if (empty($googleId) || empty($googleEmail)) {
        jsonResponse(['error' => 'Erro ao obter informações do Google'], 400);
    }
    
    // Check if Google account is already linked to another user
    $existingUser = $database->get('users', 'id', ['googleid' => $googleId]);
    if ($existingUser && $existingUser['id'] !== $user['id']) {
        jsonResponse(['error' => 'Esta conta Google já está associada a outro utilizador'], 409);
    }
    
    // Check if email matches
    if ($googleEmail !== $user['email']) {
        jsonResponse(['error' => 'O email da conta Google não corresponde ao email da tua conta'], 400);
    }
    
    // Link Google account
    $database->update('users', ['googleid' => $googleId], ['id' => $user['id']]);
    
    // Update avatar if empty
    if (empty($user['avatar']) && !empty($googleUser['picture'])) {
        $database->update('users', ['avatar' => $googleUser['picture']], ['id' => $user['id']]);
    }
    
    jsonResponse(['success' => true, 'message' => 'Conta Google associada com sucesso']);
}
