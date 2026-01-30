<?php
require_once __DIR__ . '/../src/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path = str_replace('/api', '', $path);
$path = rtrim($path, '/') ?: '/';

// Get query parameters
$queryParams = $_GET;
$body = json_decode(file_get_contents('php://input'), true) ?? [];

// Route handling
switch ($path) {
    case '/':
    case '/health':
        jsonResponse(['status' => 'ok', 'message' => 'OpStop API is running']);
        break;
    
    // Auth routes
    case '/auth/register':
        if ($method !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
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
        break;
    
    case '/auth/login':
        if ($method !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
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
        jsonResponse([
            'success' => true,
            'token' => $token,
            'user' => $user
        ]);
        break;
    
    case '/auth/google':
        if ($method !== 'GET') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $googleClientId = $_ENV['GOOGLE_CLIENT_ID'] ?? '';
        $backendUrl = $_ENV['BACKEND_URL'] ?? $_ENV['FRONTEND_URL'] ?? 'http://localhost';
        $apiPrefix = $_ENV['API_PREFIX'] ?? '/api';
        
        if (empty($googleClientId)) {
            jsonResponse(['error' => 'Google OAuth não configurado'], 500);
        }
        
        // Generate state token for CSRF protection
        $state = bin2hex(random_bytes(16));
        
        $redirectUri = $backendUrl . $apiPrefix . '/auth/google/callback';
        $scope = 'openid email profile';
        $authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
            'client_id' => $googleClientId,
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
        break;
    
    case '/auth/google/callback':
        if ($method !== 'GET') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $code = $queryParams['code'] ?? '';
        $state = $queryParams['state'] ?? '';
        $googleClientId = $_ENV['GOOGLE_CLIENT_ID'] ?? '';
        $googleClientSecret = $_ENV['GOOGLE_CLIENT_SECRET'] ?? '';
        $frontendUrl = $_ENV['FRONTEND_URL'] ?? 'http://localhost:5173';
        $backendUrl = $_ENV['BACKEND_URL'] ?? $_ENV['FRONTEND_URL'] ?? 'http://localhost';
        $apiPrefix = $_ENV['API_PREFIX'] ?? '/api';
        
        if (empty($code)) {
            header("Location: $frontendUrl/login?error=google_auth_failed");
            exit;
        }
        
        if (empty($googleClientId) || empty($googleClientSecret)) {
            header("Location: $frontendUrl/login?error=google_not_configured");
            exit;
        }
        
        // Exchange code for tokens
        $tokenResponse = file_get_contents('https://oauth2.googleapis.com/token', false, stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' => 'Content-Type: application/x-www-form-urlencoded',
                'content' => http_build_query([
                    'code' => $code,
                    'client_id' => $googleClientId,
                    'client_secret' => $googleClientSecret,
                    'redirect_uri' => $backendUrl . $apiPrefix . '/auth/google/callback',
                    'grant_type' => 'authorization_code'
                ])
            ]
        ]));
        
        if (!$tokenResponse) {
            header("Location: $frontendUrl/login?error=token_exchange_failed");
            exit;
        }
        
        $tokens = json_decode($tokenResponse, true);
        if (!isset($tokens['access_token'])) {
            header("Location: $frontendUrl/login?error=token_exchange_failed");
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
            header("Location: $frontendUrl/login?error=user_info_failed");
            exit;
        }
        
        $googleUser = json_decode($userInfoResponse, true);
        $googleId = $googleUser['id'] ?? '';
        $email = $googleUser['email'] ?? '';
        $name = $googleUser['name'] ?? '';
        $picture = $googleUser['picture'] ?? '';
        
        if (empty($email)) {
            header("Location: $frontendUrl/login?error=no_email");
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
        header("Location: $frontendUrl/auth/callback?token=" . urlencode($token) . "&userId=" . urlencode($user['id']));
        exit;
        break;
    
    case '/auth/google/link':
        if ($method !== 'POST') {
            jsonResponse(['error' => 'Method not allowed'], 405);
        }
        
        $user = getCurrentUser($database);
        if (!$user) {
            jsonResponse(['error' => 'Unauthorized'], 401);
        }
        
        $code = $body['code'] ?? '';
        $googleClientId = $_ENV['GOOGLE_CLIENT_ID'] ?? '';
        $googleClientSecret = $_ENV['GOOGLE_CLIENT_SECRET'] ?? '';
        $backendUrl = $_ENV['BACKEND_URL'] ?? $_ENV['FRONTEND_URL'] ?? 'http://localhost';
        $apiPrefix = $_ENV['API_PREFIX'] ?? '/api';
        
        if (empty($code)) {
            jsonResponse(['error' => 'Código de autorização não fornecido'], 400);
        }
        
        if (empty($googleClientId) || empty($googleClientSecret)) {
            jsonResponse(['error' => 'Google OAuth não configurado'], 500);
        }
        
        // Exchange code for tokens
        $tokenResponse = file_get_contents('https://oauth2.googleapis.com/token', false, stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' => 'Content-Type: application/x-www-form-urlencoded',
                'content' => http_build_query([
                    'code' => $code,
                    'client_id' => $googleClientId,
                    'client_secret' => $googleClientSecret,
                    'redirect_uri' => $backendUrl . $apiPrefix . '/auth/google/link',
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
        break;
    
    // Posts routes
    case '/posts':
        if ($method === 'GET') {
            $category = $queryParams['category'] ?? 'all';
            $districts = $queryParams['districts'] ?? '';
            $userId = $queryParams['userId'] ?? null;
            $limit = (int)($queryParams['limit'] ?? 20);
            $offset = (int)($queryParams['offset'] ?? 0);
            
            $where = ['isActive' => true];
            
            if ($category !== 'all') {
                $where['category'] = $category;
            }
            
            if ($userId) {
                $where['userId'] = $userId;
            }
            
            if ($districts) {
                $districtArray = array_filter(array_map('trim', explode(',', $districts)));
                if (!empty($districtArray)) {
                    $where['district[IN]'] = $districtArray;
                }
            }
            
            $posts = $database->select('posts', [
                '[>]users' => ['userId' => 'id']
            ], [
                'posts.id',
                'posts.userId',
                'posts.title',
                'posts.description',
                'posts.category',
                'posts.district',
                'posts.latitude',
                'posts.longitude',
                'posts.address',
                'posts.mediaUrls',
                'posts.isActive',
                'posts.viewCount',
                'posts.allowReactions',
                'posts.allowComments',
                'posts.createdAt',
                'posts.updatedAt',
                'users.username',
                'users.name',
                'users.avatar'
            ], [
                'AND' => $where,
                'ORDER' => ['posts.createdAt' => 'DESC'],
                'LIMIT' => [$offset, $limit]
            ]);
            
            // Get reactions for posts
            $currentUser = getCurrentUser($database);
            $postIds = array_column($posts, 'id');
            
            if (!empty($postIds) && $currentUser) {
                $reactions = $database->select('reactions', '*', [
                    'AND' => [
                        'targetType' => 'post',
                        'targetId' => $postIds,
                        'userId' => $currentUser['id'],
                        'isActive' => true
                    ]
                ]);
                
                $reactionsMap = [];
                foreach ($reactions as $reaction) {
                    $reactionsMap[$reaction['targetId']] = $reaction['reactionType'];
                }
                
                foreach ($posts as &$post) {
                    $post['userReaction'] = $reactionsMap[$post['id']] ?? null;
                }
            }
            
            // Parse mediaUrls JSON
            foreach ($posts as &$post) {
                if ($post['mediaUrls']) {
                    $post['mediaUrls'] = json_decode($post['mediaUrls'], true) ?? [];
                } else {
                    $post['mediaUrls'] = [];
                }
            }
            
            jsonResponse(['success' => true, 'posts' => $posts]);
        }
        
        if ($method === 'POST') {
            $user = getCurrentUser($database);
            if (!$user) {
                jsonResponse(['error' => 'Unauthorized'], 401);
            }
            
            $title = $body['title'] ?? '';
            $description = $body['description'] ?? '';
            $category = $body['category'] ?? '';
            $district = $body['district'] ?? '';
            $latitude = $body['latitude'] ?? null;
            $longitude = $body['longitude'] ?? null;
            $address = $body['address'] ?? '';
            $mediaUrls = $body['mediaUrls'] ?? [];
            
            if (empty($title) || empty($category) || empty($district)) {
                jsonResponse(['error' => 'Title, category and district are required'], 400);
            }
            
            $postId = generateUuid();
            
            $database->insert('posts', [
                'id' => $postId,
                'userId' => $user['id'],
                'title' => $title,
                'description' => $description,
                'category' => $category,
                'district' => $district,
                'latitude' => $latitude,
                'longitude' => $longitude,
                'address' => $address,
                'mediaUrls' => json_encode($mediaUrls),
                'isActive' => true,
                'viewCount' => 0,
                'allowReactions' => true,
                'allowComments' => true
            ]);
            
            $post = $database->get('posts', '*', ['id' => $postId]);
            $post['mediaUrls'] = json_decode($post['mediaUrls'], true) ?? [];
            
            jsonResponse(['success' => true, 'post' => $post], 201);
        }
        
        jsonResponse(['error' => 'Method not allowed'], 405);
        break;
    
    default:
        // Dynamic routes
        if (preg_match('/^\/posts\/([a-f0-9-]+)$/', $path, $matches)) {
            $postId = $matches[1];
            
            if ($method === 'GET') {
            $post = $database->get('posts', [
                '[>]users' => ['userId' => 'id']
            ], [
                'posts.id',
                'posts.userId',
                'posts.title',
                'posts.description',
                'posts.category',
                'posts.district',
                'posts.latitude',
                'posts.longitude',
                'posts.address',
                'posts.mediaUrls',
                'posts.isActive',
                'posts.viewCount',
                'posts.allowReactions',
                'posts.allowComments',
                'posts.createdAt',
                'posts.updatedAt',
                'users.username',
                'users.name',
                'users.avatar'
            ], [
                'posts.id' => $postId,
                'posts.isActive' => true
            ]);
            
            if (!$post) {
                jsonResponse(['error' => 'Post not found'], 404);
            }
            
            $post['mediaUrls'] = json_decode($post['mediaUrls'], true) ?? [];
            
            // Increment view count
            $database->update('posts', ['viewCount[+]' => 1], ['id' => $postId]);
            
            jsonResponse(['success' => true, 'post' => $post]);
        }
        
        if ($method === 'PUT') {
            $user = getCurrentUser($database);
            if (!$user) {
                jsonResponse(['error' => 'Unauthorized'], 401);
            }
            
            $post = $database->get('posts', '*', ['id' => $postId]);
            if (!$post) {
                jsonResponse(['error' => 'Post not found'], 404);
            }
            
            if ($post['userId'] !== $user['id'] && $user['role'] !== 'admin' && $user['role'] !== 'moderator') {
                jsonResponse(['error' => 'Forbidden'], 403);
            }
            
            $updateData = [];
            if (isset($body['title'])) $updateData['title'] = $body['title'];
            if (isset($body['description'])) $updateData['description'] = $body['description'];
            if (isset($body['category'])) $updateData['category'] = $body['category'];
            if (isset($body['district'])) $updateData['district'] = $body['district'];
            if (isset($body['latitude'])) $updateData['latitude'] = $body['latitude'];
            if (isset($body['longitude'])) $updateData['longitude'] = $body['longitude'];
            if (isset($body['address'])) $updateData['address'] = $body['address'];
            if (isset($body['mediaUrls'])) $updateData['mediaUrls'] = json_encode($body['mediaUrls']);
            if (isset($body['allowReactions'])) $updateData['allowReactions'] = (bool)$body['allowReactions'];
            if (isset($body['allowComments'])) $updateData['allowComments'] = (bool)$body['allowComments'];
            
            $database->update('posts', $updateData, ['id' => $postId]);
            
            $updatedPost = $database->get('posts', '*', ['id' => $postId]);
            $updatedPost['mediaUrls'] = json_decode($updatedPost['mediaUrls'], true) ?? [];
            
            jsonResponse(['success' => true, 'post' => $updatedPost]);
        }
        
        if ($method === 'DELETE') {
            $user = getCurrentUser($database);
            if (!$user) {
                jsonResponse(['error' => 'Unauthorized'], 401);
            }
            
            $post = $database->get('posts', '*', ['id' => $postId]);
            if (!$post) {
                jsonResponse(['error' => 'Post not found'], 404);
            }
            
            if ($post['userId'] !== $user['id'] && $user['role'] !== 'admin' && $user['role'] !== 'moderator') {
                jsonResponse(['error' => 'Forbidden'], 403);
            }
            
            $database->update('posts', ['isActive' => false], ['id' => $postId]);
            jsonResponse(['success' => true, 'message' => 'Post deleted']);
        }
        
        jsonResponse(['error' => 'Method not allowed'], 405);
        } elseif (preg_match('/^\/users\/([a-f0-9-]+)$/', $path, $matches)) {
            $userId = $matches[1];
            
            if ($method === 'GET') {
                $user = $database->get('users', [
                    'id',
                    'email',
                    'username',
                    'name',
                    'avatar',
                    'reputation',
                    'points',
                    'level',
                    'role',
                    'subscriptionPlan',
                    'isAuthorityAgent',
                    'authorityType',
                    'website',
                    'facebook',
                    'favoriteDistricts',
                    'createdAt'
                ], ['id' => $userId]);
                
                if (!$user) {
                    jsonResponse(['error' => 'User not found'], 404);
                }
                
                // Get user stats
                $postCount = $database->count('posts', ['AND' => ['userId' => $userId, 'isActive' => true]]);
                $commentCount = $database->count('comments', ['AND' => ['userId' => $userId, 'isActive' => true]]);
                
                $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
                $user['stats'] = [
                    'posts' => $postCount,
                    'comments' => $commentCount
                ];
                
                jsonResponse(['success' => true, 'user' => $user]);
            }
            
            jsonResponse(['error' => 'Method not allowed'], 405);
        } else {
            jsonResponse(['error' => 'Route not found'], 404);
        }
        break;
    
    case '/comments':
        if ($method === 'GET') {
            $postId = $queryParams['postId'] ?? null;
            
            if (!$postId) {
                jsonResponse(['error' => 'postId is required'], 400);
            }
            
            $comments = $database->select('comments', [
                '[>]users' => ['userId' => 'id']
            ], [
                'comments.id',
                'comments.postId',
                'comments.userId',
                'comments.parentCommentId',
                'comments.content',
                'comments.mediaUrls',
                'comments.isActive',
                'comments.isEdited',
                'comments.createdAt',
                'comments.updatedAt',
                'users.username',
                'users.name',
                'users.avatar'
            ], [
                'AND' => [
                    'comments.postId' => $postId,
                    'comments.isActive' => true,
                    'comments.parentCommentId' => null
                ],
                'ORDER' => ['comments.createdAt' => 'DESC']
            ]);
            
            foreach ($comments as &$comment) {
                $comment['mediaUrls'] = json_decode($comment['mediaUrls'], true) ?? [];
            }
            
            jsonResponse(['success' => true, 'comments' => $comments]);
        }
        
        if ($method === 'POST') {
            $user = getCurrentUser($database);
            if (!$user) {
                jsonResponse(['error' => 'Unauthorized'], 401);
            }
            
            $postId = $body['postId'] ?? '';
            $content = $body['content'] ?? '';
            $parentCommentId = $body['parentCommentId'] ?? null;
            $mediaUrls = $body['mediaUrls'] ?? [];
            
            if (empty($postId) || empty($content)) {
                jsonResponse(['error' => 'postId and content are required'], 400);
            }
            
            $commentId = generateUuid();
            
            $database->insert('comments', [
                'id' => $commentId,
                'postId' => $postId,
                'userId' => $user['id'],
                'parentCommentId' => $parentCommentId,
                'content' => $content,
                'mediaUrls' => json_encode($mediaUrls),
                'isActive' => true,
                'isEdited' => false
            ]);
            
            $comment = $database->get('comments', [
                '[>]users' => ['userId' => 'id']
            ], [
                'comments.id',
                'comments.postId',
                'comments.userId',
                'comments.parentCommentId',
                'comments.content',
                'comments.mediaUrls',
                'comments.isActive',
                'comments.createdAt',
                'users.username',
                'users.name',
                'users.avatar'
            ], [
                'comments.id' => $commentId
            ]);
            
            $comment['mediaUrls'] = json_decode($comment['mediaUrls'], true) ?? [];
            
            jsonResponse(['success' => true, 'comment' => $comment], 201);
        }
        
        jsonResponse(['error' => 'Method not allowed'], 405);
        break;
    
    // Reactions routes
    case '/reactions':
        if ($method === 'POST') {
            $user = getCurrentUser($database);
            if (!$user) {
                jsonResponse(['error' => 'Unauthorized'], 401);
            }
            
            $targetType = $body['targetType'] ?? '';
            $targetId = $body['targetId'] ?? '';
            $reactionType = $body['reactionType'] ?? '';
            
            if (empty($targetType) || empty($targetId) || empty($reactionType)) {
                jsonResponse(['error' => 'targetType, targetId and reactionType are required'], 400);
            }
            
            if (!in_array($targetType, ['post', 'comment']) || !in_array($reactionType, ['like', 'dislike'])) {
                jsonResponse(['error' => 'Invalid targetType or reactionType'], 400);
            }
            
            // Check if reaction exists
            $existing = $database->get('reactions', '*', [
                'AND' => [
                    'userId' => $user['id'],
                    'targetType' => $targetType,
                    'targetId' => $targetId,
                    'isActive' => true
                ]
            ]);
            
            if ($existing) {
                if ($existing['reactionType'] === $reactionType) {
                    // Remove reaction (toggle off)
                    $database->update('reactions', ['isActive' => false], ['id' => $existing['id']]);
                    jsonResponse(['success' => true, 'reaction' => null, 'action' => 'removed']);
                } else {
                    // Update reaction type
                    $database->update('reactions', ['reactionType' => $reactionType], ['id' => $existing['id']]);
                    $updated = $database->get('reactions', '*', ['id' => $existing['id']]);
                    jsonResponse(['success' => true, 'reaction' => $updated, 'action' => 'updated']);
                }
            } else {
                // Create new reaction
                $reactionId = generateUuid();
                $database->insert('reactions', [
                    'id' => $reactionId,
                    'userId' => $user['id'],
                    'targetType' => $targetType,
                    'targetId' => $targetId,
                    'reactionType' => $reactionType,
                    'isActive' => true
                ]);
                
                $reaction = $database->get('reactions', '*', ['id' => $reactionId]);
                jsonResponse(['success' => true, 'reaction' => $reaction, 'action' => 'created'], 201);
            }
        }
        
        jsonResponse(['error' => 'Method not allowed'], 405);
        break;
}
