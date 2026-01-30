<?php
// Posts routes

// Get posts
if ($path === '/posts' && $method === 'GET') {
    $routeHandled = true;
    
    $category = $queryParams['category'] ?? 'all';
    $districts = $queryParams['districts'] ?? '';
    $userId = $queryParams['userId'] ?? null;
    $limit = (int)($queryParams['limit'] ?? 20);
    $offset = (int)($queryParams['offset'] ?? 0);
    
    // Build where conditions
    $where = ['isActive' => true];
    
    if ($category !== 'all') {
        $where['category'] = $category;
    }
    
    if ($userId) {
        $where['userId'] = $userId;
    }
    
    // Handle districts filter
    if ($districts) {
        $districtArray = array_filter(array_map('trim', explode(',', $districts)));
        if (!empty($districtArray)) {
            if (count($districtArray) === 1) {
                $where['district'] = $districtArray[0];
            } else {
                // For multiple districts, use raw SQL with FIND_IN_SET or IN
                // Build SQL condition manually
                $placeholders = [];
                foreach ($districtArray as $district) {
                    $placeholders[] = $database->quote($district);
                }
                $districtSql = 'district IN (' . implode(',', $placeholders) . ')';
                $where['#district'] = $districtSql;
            }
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
    ], array_merge($where, [
        'ORDER' => ['posts.createdAt' => 'DESC'],
        'LIMIT' => [$offset, $limit]
    ]));
    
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

// Create post
if ($path === '/posts' && $method === 'POST') {
    $routeHandled = true;
    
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
    
    if (empty($title) || empty($category) || empty($district)) {
        jsonResponse(['error' => 'Title, category and district are required'], 400);
    }
    
    // Handle file uploads
    $mediaUrls = [];
    if (isset($_FILES['images']) && is_array($_FILES['images']['name'])) {
        $allowedTypes = array_merge(ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES);
        
        for ($i = 0; $i < count($_FILES['images']['name']); $i++) {
            if ($_FILES['images']['error'][$i] === UPLOAD_ERR_OK) {
                $file = [
                    'name' => $_FILES['images']['name'][$i],
                    'type' => $_FILES['images']['type'][$i],
                    'tmp_name' => $_FILES['images']['tmp_name'][$i],
                    'error' => $_FILES['images']['error'][$i],
                    'size' => $_FILES['images']['size'][$i]
                ];
                
                $uploadResult = uploadFile($file, MEDIA_POSTS, $allowedTypes);
                if ($uploadResult['success']) {
                    $mediaUrls[] = $uploadResult['filename'];
                }
            }
        }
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

// Get single post
if (preg_match('/^\/posts\/([a-f0-9-]+)$/', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    $postId = $matches[1];
    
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

// Update post
if (preg_match('/^\/posts\/([a-f0-9-]+)$/', $path, $matches) && $method === 'PUT') {
    $routeHandled = true;
    $postId = $matches[1];
    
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
    if (isset($body['allowReactions'])) $updateData['allowReactions'] = (bool)$body['allowReactions'];
    if (isset($body['allowComments'])) $updateData['allowComments'] = (bool)$body['allowComments'];
    
    // Handle file uploads if provided
    if (isset($_FILES['images']) && is_array($_FILES['images']['name'])) {
        $allowedTypes = array_merge(ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES);
        $existingMedia = json_decode($post['mediaUrls'], true) ?? [];
        $newMedia = [];
        
        // Keep existing files if not deleted
        $filesToKeep = $body['filesToKeep'] ?? [];
        foreach ($existingMedia as $file) {
            if (in_array($file, $filesToKeep)) {
                $newMedia[] = $file;
            }
        }
        
        // Add new files
        for ($i = 0; $i < count($_FILES['images']['name']); $i++) {
            if ($_FILES['images']['error'][$i] === UPLOAD_ERR_OK) {
                $file = [
                    'name' => $_FILES['images']['name'][$i],
                    'type' => $_FILES['images']['type'][$i],
                    'tmp_name' => $_FILES['images']['tmp_name'][$i],
                    'error' => $_FILES['images']['error'][$i],
                    'size' => $_FILES['images']['size'][$i]
                ];
                
                $uploadResult = uploadFile($file, MEDIA_POSTS, $allowedTypes);
                if ($uploadResult['success']) {
                    $newMedia[] = $uploadResult['filename'];
                }
            }
        }
        
        $updateData['mediaUrls'] = json_encode($newMedia);
    }
    
    $database->update('posts', $updateData, ['id' => $postId]);
    
    $updatedPost = $database->get('posts', '*', ['id' => $postId]);
    $updatedPost['mediaUrls'] = json_decode($updatedPost['mediaUrls'], true) ?? [];
    
    jsonResponse(['success' => true, 'post' => $updatedPost]);
}

// Delete post
if (preg_match('/^\/posts\/([a-f0-9-]+)$/', $path, $matches) && $method === 'DELETE') {
    $routeHandled = true;
    $postId = $matches[1];
    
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
    
    // Delete associated media files
    $mediaUrls = json_decode($post['mediaUrls'], true) ?? [];
    foreach ($mediaUrls as $filename) {
        deleteFile(MEDIA_POSTS . '/' . $filename);
    }
    
    $database->update('posts', ['isActive' => false], ['id' => $postId]);
    jsonResponse(['success' => true, 'message' => 'Post deleted']);
}
