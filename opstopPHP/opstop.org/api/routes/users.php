<?php
// Users routes

// Get current user profile (/users/me)
if ($path === '/users/me' && $method === 'GET') {
    $routeHandled = true;
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    // Remove password from response
    unset($user['password']);
    
    // Get user stats
    $postCount = $database->count('posts', ['AND' => ['userId' => $user['id'], 'isActive' => true]]);
    $commentCount = $database->count('comments', ['AND' => ['userId' => $user['id'], 'isActive' => true]]);
    
    // Get likes received
    $likesReceived = 0;
    $userPosts = $database->select('posts', 'id', ['userId' => $user['id'], 'isActive' => true]);
    $userComments = $database->select('comments', 'id', ['userId' => $user['id'], 'isActive' => true]);
    
    if (!empty($userPosts)) {
        $postIds = array_column($userPosts, 'id');
        $likesReceived += $database->count('reactions', [
            'AND' => [
                'targetType' => 'post',
                'targetId' => $postIds,
                'reactionType' => 'like',
                'isActive' => true
            ]
        ]);
    }
    
    if (!empty($userComments)) {
        $commentIds = array_column($userComments, 'id');
        $likesReceived += $database->count('reactions', [
            'AND' => [
                'targetType' => 'comment',
                'targetId' => $commentIds,
                'reactionType' => 'like',
                'isActive' => true
            ]
        ]);
    }
    
    // Parse JSON fields
    if (isset($user['favoriteDistricts'])) {
        $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
    }

    // Points system: total points and recent history from points table
    try {
        $totalPoints = $database->sum('points', 'pointsChange', [
            'userId' => $user['id']
        ]);
        $user['pointsTotal'] = $totalPoints !== null ? (int)$totalPoints : 0;

        // Recent points history (last 100 entries)
        $pointsHistory = $database->select('points', [
            'id',
            'sourceType',
            'sourceId',
            'pointsChange',
            'reason',
            'createdAt',
            'createdBy'
        ], [
            'userId' => $user['id'],
            'ORDER' => ['createdAt' => 'DESC'],
            'LIMIT' => 100
        ]);
        $user['pointsHistory'] = $pointsHistory ?: [];
    } catch (Exception $e) {
        // If points table does not exist or query fails, fall back gracefully
        $user['pointsTotal'] = (int)($user['points'] ?? 0);
        $user['pointsHistory'] = [];
    }
    
    $user['stats'] = [
        'posts' => $postCount,
        'comments' => $commentCount,
        'likesReceived' => $likesReceived
    ];
    
    jsonResponse(['success' => true, 'user' => $user]);
}

// Update current user profile (/users/me)
if ($path === '/users/me' && $method === 'PUT') {
    $routeHandled = true;
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $updateData = [];
    if (isset($body['name'])) $updateData['name'] = $body['name'];
    if (isset($body['username'])) $updateData['username'] = $body['username'];
    if (isset($body['website'])) $updateData['website'] = $body['website'];
    if (isset($body['facebook'])) $updateData['facebook'] = $body['facebook'];
    if (isset($body['favoriteDistricts'])) {
        $updateData['favoriteDistricts'] = json_encode($body['favoriteDistricts']);
    }
    
    // Handle avatar upload
    if (isset($_FILES['avatar']) && $_FILES['avatar']['error'] === UPLOAD_ERR_OK) {
        $file = $_FILES['avatar'];
        $uploadResult = uploadFile($file, MEDIA_AVATARS, ALLOWED_IMAGE_TYPES);
        
        if ($uploadResult['success']) {
            // Delete old avatar if exists
            if (!empty($user['avatar']) && strpos($user['avatar'], '/media/avatars/') !== false) {
                $oldFilename = basename($user['avatar']);
                deleteFile(MEDIA_AVATARS . '/' . $oldFilename);
            }
            
            $updateData['avatar'] = $uploadResult['url'];
        }
    }
    
    if (!empty($updateData)) {
        $database->update('users', $updateData, ['id' => $user['id']]);
        $updatedUser = $database->get('users', '*', ['id' => $user['id']]);
        unset($updatedUser['password']);
        
        if (isset($updatedUser['favoriteDistricts'])) {
            $updatedUser['favoriteDistricts'] = json_decode($updatedUser['favoriteDistricts'], true) ?? [];
        }
        
        jsonResponse(['success' => true, 'user' => $updatedUser]);
    }
    
    jsonResponse(['error' => 'No data to update'], 400);
}

// Get user profile by email
if ($path === '/users/by-email' && $method === 'GET') {
    $routeHandled = true;
    $email = $queryParams['email'] ?? '';
    
    if (empty($email)) {
        jsonResponse(['error' => 'Email is required'], 400);
    }
    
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
    ], ['email' => $email]);
    
    if (!$user) {
        jsonResponse(['error' => 'User not found'], 404);
    }
    
    // Get user stats (same as by ID)
    $postCount = $database->count('posts', ['AND' => ['userId' => $user['id'], 'isActive' => true]]);
    $commentCount = $database->count('comments', ['AND' => ['userId' => $user['id'], 'isActive' => true]]);
    
    // Get likes received
    $likesReceived = 0;
    $userPosts = $database->select('posts', 'id', ['userId' => $user['id'], 'isActive' => true]);
    $userComments = $database->select('comments', 'id', ['userId' => $user['id'], 'isActive' => true]);
    
    if (!empty($userPosts)) {
        $postIds = array_column($userPosts, 'id');
        $likesReceived += $database->count('reactions', [
            'AND' => [
                'targetType' => 'post',
                'targetId' => $postIds,
                'reactionType' => 'like',
                'isActive' => true
            ]
        ]);
    }
    
    if (!empty($userComments)) {
        $commentIds = array_column($userComments, 'id');
        $likesReceived += $database->count('reactions', [
            'AND' => [
                'targetType' => 'comment',
                'targetId' => $commentIds,
                'reactionType' => 'like',
                'isActive' => true
            ]
        ]);
    }
    
    $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
    $user['stats'] = [
        'posts' => $postCount,
        'comments' => $commentCount,
        'likesReceived' => $likesReceived
    ];

    // Points system: total points and recent history from points table
    try {
        $totalPoints = $database->sum('points', 'pointsChange', [
            'userId' => $user['id']
        ]);
        $user['pointsTotal'] = $totalPoints !== null ? (int)$totalPoints : 0;

        $pointsHistory = $database->select('points', [
            'id',
            'sourceType',
            'sourceId',
            'pointsChange',
            'reason',
            'createdAt',
            'createdBy'
        ], [
            'userId' => $user['id'],
            'ORDER' => ['createdAt' => 'DESC'],
            'LIMIT' => 100
        ]);
        $user['pointsHistory'] = $pointsHistory ?: [];
    } catch (Exception $e) {
        $user['pointsTotal'] = (int)($user['points'] ?? 0);
        $user['pointsHistory'] = [];
    }
    
    jsonResponse(['success' => true, 'user' => $user]);
}

// Get user profile by ID
if (preg_match('/^\/users\/([a-f0-9-]+)$/', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    $userId = $matches[1];
    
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
    
    // Get likes received
    $likesReceived = 0;
    $userPosts = $database->select('posts', 'id', ['userId' => $userId, 'isActive' => true]);
    $userComments = $database->select('comments', 'id', ['userId' => $userId, 'isActive' => true]);
    
    if (!empty($userPosts)) {
        $postIds = array_column($userPosts, 'id');
        $likesReceived += $database->count('reactions', [
            'AND' => [
                'targetType' => 'post',
                'targetId' => $postIds,
                'reactionType' => 'like',
                'isActive' => true
            ]
        ]);
    }
    
    if (!empty($userComments)) {
        $commentIds = array_column($userComments, 'id');
        $likesReceived += $database->count('reactions', [
            'AND' => [
                'targetType' => 'comment',
                'targetId' => $commentIds,
                'reactionType' => 'like',
                'isActive' => true
            ]
        ]);
    }
    
    $user['favoriteDistricts'] = json_decode($user['favoriteDistricts'], true) ?? [];
    $user['stats'] = [
        'posts' => $postCount,
        'comments' => $commentCount,
        'likesReceived' => $likesReceived
    ];

    // Points system: total points and recent history from points table
    try {
        $totalPoints = $database->sum('points', 'pointsChange', [
            'userId' => $userId
        ]);
        $user['pointsTotal'] = $totalPoints !== null ? (int)$totalPoints : 0;

        $pointsHistory = $database->select('points', [
            'id',
            'sourceType',
            'sourceId',
            'pointsChange',
            'reason',
            'createdAt',
            'createdBy'
        ], [
            'userId' => $userId,
            'ORDER' => ['createdAt' => 'DESC'],
            'LIMIT' => 100
        ]);
        $user['pointsHistory'] = $pointsHistory ?: [];
    } catch (Exception $e) {
        $user['pointsTotal'] = (int)($user['points'] ?? 0);
        $user['pointsHistory'] = [];
    }
    
    jsonResponse(['success' => true, 'user' => $user]);
}

// Update user profile
if ($path === '/users/profile' && $method === 'PUT') {
    $routeHandled = true;
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $updateData = [];
    if (isset($body['name'])) $updateData['name'] = $body['name'];
    if (isset($body['username'])) $updateData['username'] = $body['username'];
    if (isset($body['website'])) $updateData['website'] = $body['website'];
    if (isset($body['facebook'])) $updateData['facebook'] = $body['facebook'];
    if (isset($body['favoriteDistricts'])) {
        $updateData['favoriteDistricts'] = json_encode($body['favoriteDistricts']);
    }
    
    // Handle avatar upload
    if (isset($_FILES['avatar']) && $_FILES['avatar']['error'] === UPLOAD_ERR_OK) {
        $file = $_FILES['avatar'];
        $uploadResult = uploadFile($file, MEDIA_AVATARS, ALLOWED_IMAGE_TYPES);
        
        if ($uploadResult['success']) {
            // Delete old avatar if exists
            if (!empty($user['avatar']) && strpos($user['avatar'], '/media/avatars/') !== false) {
                $oldFilename = basename($user['avatar']);
                deleteFile(MEDIA_AVATARS . '/' . $oldFilename);
            }
            
            $updateData['avatar'] = $uploadResult['url'];
        }
    }
    
    if (!empty($updateData)) {
        $database->update('users', $updateData, ['id' => $user['id']]);
        $updatedUser = $database->get('users', '*', ['id' => $user['id']]);
        unset($updatedUser['password']);
        
        if (isset($updatedUser['favoriteDistricts'])) {
            $updatedUser['favoriteDistricts'] = json_decode($updatedUser['favoriteDistricts'], true) ?? [];
        }
        
        jsonResponse(['success' => true, 'user' => $updatedUser]);
    }
    
    jsonResponse(['error' => 'No data to update'], 400);
}
