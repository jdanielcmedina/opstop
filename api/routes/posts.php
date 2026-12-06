<?php
use Medoo\Medoo;
use Medoo\Raw;

if (!function_exists('opstop_normalize_media')) {
function opstop_normalize_media($media, $folder) {
    if (!is_array($media)) {
        return [];
    }
    return array_map(function ($m) use ($folder) {
        if (!is_string($m) || $m === '') {
            return $m;
        }
        if (strpos($m, 'http://') === 0 || strpos($m, 'https://') === 0 || strpos($m, '/') === 0) {
            return $m;
        }
        return '/media/' . $folder . '/' . $m;
    }, array_values($media));
}
}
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
                // For multiple districts, use IN clause
                $where['district'] = $districtArray;
            }
        }
    }
    
    $posts = $database->select('posts', [
        '[>]users' => ['userId' => 'id']
    ], [
        'posts.id',
        'posts.userId',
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
        'users.avatar',
        'users.photo_url'
    ], array_merge($where, [
        'ORDER' => ['posts.createdAt' => 'DESC'],
        'LIMIT' => [$offset, $limit]
    ]));

    $postIds = array_column($posts, 'id');
    $currentUser = getCurrentUser($database);

    // Aggregate comment counts (schema-tolerant: comments may use alert_id/author_id)
    $commentCounts = [];
    if (!empty($postIds)) {
        try {
            $commentRows = $database->select('comments', [
                'postId',
                'count' => Medoo::raw('COUNT(*)')
            ], [
                'postId' => $postIds,
                'isActive' => true,
                'parentCommentId' => null,
                'GROUP' => 'postId'
            ]);
            foreach ($commentRows as $row) {
                $commentCounts[$row['postId']] = (int)$row['count'];
            }
        } catch (Exception $e) {
            error_log('[POSTS_FEED_COMMENTS] ' . $e->getMessage());
        }
    }

    // Aggregate reactions counts and user reactions
    $likeCounts = [];
    $dislikeCounts = [];
    $userReactions = [];
    if (!empty($postIds)) {
        // Like counts
        $likeRows = $database->select('reactions', [
            'targetId',
            'count' => Medoo::raw('COUNT(*)')
        ], [
            'targetType' => 'post',
            'targetId' => $postIds,
            'reactionType' => 'like',
            'isActive' => true,
            'GROUP' => 'targetId'
        ]);
        foreach ($likeRows as $row) {
            $likeCounts[$row['targetId']] = (int)$row['count'];
        }
        // Dislike counts
        $dislikeRows = $database->select('reactions', [
            'targetId',
            'count' => Medoo::raw('COUNT(*)')
        ], [
            'targetType' => 'post',
            'targetId' => $postIds,
            'reactionType' => 'dislike',
            'isActive' => true,
            'GROUP' => 'targetId'
        ]);
        foreach ($dislikeRows as $row) {
            $dislikeCounts[$row['targetId']] = (int)$row['count'];
        }
        // User reactions
        if ($currentUser) {
            $userReactionRows = $database->select('reactions', [
                'targetId',
                'reactionType'
            ], [
                'targetType' => 'post',
                'targetId' => $postIds,
                'userId' => $currentUser['id'],
                'isActive' => true
            ]);
            foreach ($userReactionRows as $row) {
                $userReactions[$row['targetId']] = $row['reactionType'];
            }
        }
    }

    // Parse mediaUrls JSON and add counts to each post
    foreach ($posts as &$post) {
        if ($post['mediaUrls']) {
            $post['mediaUrls'] = opstop_normalize_media(json_decode($post['mediaUrls'], true) ?? [], 'posts');
        } else {
            $post['mediaUrls'] = [];
        }
        $post['commentCount'] = isset($commentCounts[$post['id']]) ? (int)$commentCounts[$post['id']] : 0;
        $post['likeCount'] = isset($likeCounts[$post['id']]) ? (int)$likeCounts[$post['id']] : 0;
        $post['dislikeCount'] = isset($dislikeCounts[$post['id']]) ? (int)$dislikeCounts[$post['id']] : 0;
        $post['userReaction'] = isset($userReactions[$post['id']]) ? $userReactions[$post['id']] : null;
        
        // Transform user fields into profile objects for frontend
        $profileData = [
            'id' => $post['userId'] ?? null,
            'username' => $post['username'] ?? null,
            'name' => $post['name'] ?? null,
            'avatarUrl' => $post['avatar'] ?? ($post['photo_url'] ?? null)
        ];
        $post['profile'] = $profileData;
        $post['profiles'] = $profileData;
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

    // Suporte a multipart/form-data e JSON
    $description = $body['description'] ?? $_POST['description'] ?? '';
    $category = $body['category'] ?? $_POST['category'] ?? '';
    $district = $body['district'] ?? $_POST['district'] ?? '';
    $latitude = $body['latitude'] ?? $_POST['latitude'] ?? null;
    $longitude = $body['longitude'] ?? $_POST['longitude'] ?? null;
    $address = $body['address'] ?? $_POST['address'] ?? '';
    $allowReactions = isset($body['allowReactions']) || isset($_POST['allowReactions']) 
        ? (bool)($body['allowReactions'] ?? $_POST['allowReactions']) 
        : true;
    $allowComments = isset($body['allowComments']) || isset($_POST['allowComments']) 
        ? (bool)($body['allowComments'] ?? $_POST['allowComments']) 
        : true;

    if (empty($category) || empty($district)) {
        jsonResponse(['error' => 'Category and district are required'], 400);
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
    } elseif (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
        $allowedTypes = array_merge(ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES);
        $uploadResult = uploadFile($_FILES['image'], MEDIA_POSTS, $allowedTypes);
        if ($uploadResult['success']) {
            $mediaUrls[] = $uploadResult['filename'];
        }
    }
    
    $postId = generateUuid();
    
    $database->insert('posts', [
        'id' => $postId,
        'userId' => $user['id'],
        'description' => $description,
        'category' => $category,
        'district' => $district,
        'latitude' => $latitude,
        'longitude' => $longitude,
        'address' => $address,
        'mediaUrls' => json_encode($mediaUrls),
        'isActive' => true,
        'viewCount' => 0,
        'allowReactions' => $allowReactions ? 1 : 0,
        'allowComments' => $allowComments ? 1 : 0
    ]);
    
    $post = $database->get('posts', '*', ['id' => $postId]);
    $post['mediaUrls'] = opstop_normalize_media(json_decode($post['mediaUrls'], true) ?? [], 'posts');
    
    jsonResponse(['success' => true, 'post' => $post], 201);
}

// Get single post
if (preg_match('/^\/posts\/([A-Za-z0-9_-]+)$/', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    $postId = $matches[1];
    
    $post = $database->get('posts', [
        '[>]users' => ['userId' => 'id']
    ], [
        'posts.id',
        'posts.userId',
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
        'users.avatar',
        'users.photo_url'
    ], [
        'posts.id' => $postId,
        'posts.isActive' => true
    ]);
    
    if (!$post) {
        jsonResponse(['error' => 'Post not found'], 404);
    }
    
    $post['mediaUrls'] = opstop_normalize_media(json_decode($post['mediaUrls'], true) ?? [], 'posts');
    
    // Attach author profile for the post detail page
    $post['profile'] = [
        'id' => $post['userId'],
        'username' => $post['username'] ?? null,
        'name' => $post['name'] ?? null,
        'avatarUrl' => $post['avatar'] ?? ($post['photo_url'] ?? null)
    ];
    $post['profiles'] = $post['profile'];

    // Increment view count
    $database->update('posts', ['viewCount[+]' => 1], ['id' => $postId]);

    jsonResponse(['success' => true, 'post' => $post]);
}

// Update post
if (preg_match('/^\/posts\/([A-Za-z0-9_-]+)$/', $path, $matches) && $method === 'PUT') {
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
    if (isset($body['description'])) $updateData['description'] = $body['description'];
    if (isset($body['category'])) $updateData['category'] = $body['category'];
    if (isset($body['district'])) $updateData['district'] = $body['district'];
    if (isset($body['latitude'])) $updateData['latitude'] = $body['latitude'];
    if (isset($body['longitude'])) $updateData['longitude'] = $body['longitude'];
    if (isset($body['address'])) $updateData['address'] = $body['address'];
    if (isset($body['allowReactions'])) $updateData['allowReactions'] = (bool)$body['allowReactions'] ? 1 : 0;
    if (isset($body['allowComments'])) $updateData['allowComments'] = (bool)$body['allowComments'] ? 1 : 0;
    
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
    } elseif (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
        $allowedTypes = array_merge(ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES);
        $existingMedia = json_decode($post['mediaUrls'], true) ?? [];
        $filesToKeep = $body['filesToKeep'] ?? [];
        $newMedia = [];
        foreach ($existingMedia as $file) {
            if (in_array($file, $filesToKeep)) {
                $newMedia[] = $file;
            }
        }
        $uploadResult = uploadFile($_FILES['image'], MEDIA_POSTS, $allowedTypes);
        if ($uploadResult['success']) {
            $newMedia[] = $uploadResult['filename'];
        }
        $updateData['mediaUrls'] = json_encode($newMedia);
    }
    
    // Build change log (only for real changes)
    $changes = [];
    foreach ($updateData as $field => $newValue) {
        if ($field === 'mediaUrls') {
            $oldMedia = json_decode($post['mediaUrls'], true) ?? [];
            $newMedia = json_decode($newValue, true) ?? [];
            if ($oldMedia !== $newMedia) {
                $changes[$field] = ['from' => $oldMedia, 'to' => $newMedia];
            }
            continue;
        }

        if ($field === 'allowReactions' || $field === 'allowComments') {
            $oldBool = (bool)$post[$field];
            $newBool = (bool)$newValue;
            if ($oldBool !== $newBool) {
                $changes[$field] = ['from' => $oldBool, 'to' => $newBool];
            }
            continue;
        }

        $oldValue = $post[$field] ?? null;
        if ($oldValue !== $newValue) {
            $changes[$field] = ['from' => $oldValue, 'to' => $newValue];
        }
    }

    if (!empty($updateData)) {
        $updateData['updatedAt'] = date('Y-m-d H:i:s');
        $database->update('posts', $updateData, ['id' => $postId]);

        if (!empty($changes)) {
            $database->insert('posts_edit_logs', [
                'id' => generateUuid(),
                'postId' => $postId,
                'userId' => $user['id'],
                'changes' => json_encode($changes, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'createdAt' => date('Y-m-d H:i:s')
            ]);
        }
    }
    
    $updatedPost = $database->get('posts', '*', ['id' => $postId]);
    $updatedPost['mediaUrls'] = opstop_normalize_media(json_decode($updatedPost['mediaUrls'], true) ?? [], 'posts');
    
    jsonResponse(['success' => true, 'post' => $updatedPost]);
}

// Delete post
if (preg_match('/^\/posts\/([A-Za-z0-9_-]+)$/', $path, $matches) && $method === 'DELETE') {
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
