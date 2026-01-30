<?php
// Comments routes

// Get comments
if ($path === '/comments' && $method === 'GET') {
    $routeHandled = true;
    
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

// Create comment
if ($path === '/comments' && $method === 'POST') {
    $routeHandled = true;
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $postId = $body['postId'] ?? '';
    $content = $body['content'] ?? '';
    $parentCommentId = $body['parentCommentId'] ?? null;
    
    if (empty($postId) || empty($content)) {
        jsonResponse(['error' => 'postId and content are required'], 400);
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
                
                $uploadResult = uploadFile($file, MEDIA_COMMENTS, $allowedTypes);
                if ($uploadResult['success']) {
                    $mediaUrls[] = $uploadResult['filename'];
                }
            }
        }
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

// Update comment
if (preg_match('/^\/comments\/([a-f0-9-]+)$/', $path, $matches) && $method === 'PUT') {
    $routeHandled = true;
    $commentId = $matches[1];
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $comment = $database->get('comments', '*', ['id' => $commentId]);
    if (!$comment) {
        jsonResponse(['error' => 'Comment not found'], 404);
    }
    
    if ($comment['userId'] !== $user['id'] && $user['role'] !== 'admin' && $user['role'] !== 'moderator') {
        jsonResponse(['error' => 'Forbidden'], 403);
    }
    
    $updateData = [];
    if (isset($body['content'])) {
        $updateData['content'] = $body['content'];
        $updateData['isEdited'] = true;
    }
    
    // Handle file uploads if provided
    if (isset($_FILES['images']) && is_array($_FILES['images']['name'])) {
        $allowedTypes = array_merge(ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES);
        $existingMedia = json_decode($comment['mediaUrls'], true) ?? [];
        $newMedia = [];
        
        // Keep existing files if not deleted
        $filesToKeep = $body['filesToKeep'] ?? [];
        foreach ($existingMedia as $file) {
            if (in_array($file, $filesToKeep)) {
                $newMedia[] = $file;
            } else {
                // Delete removed file
                deleteFile(MEDIA_COMMENTS . '/' . $file);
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
                
                $uploadResult = uploadFile($file, MEDIA_COMMENTS, $allowedTypes);
                if ($uploadResult['success']) {
                    $newMedia[] = $uploadResult['filename'];
                }
            }
        }
        
        $updateData['mediaUrls'] = json_encode($newMedia);
    }
    
    $database->update('comments', $updateData, ['id' => $commentId]);
    
    $updatedComment = $database->get('comments', [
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
    
    $updatedComment['mediaUrls'] = json_decode($updatedComment['mediaUrls'], true) ?? [];
    
    jsonResponse(['success' => true, 'comment' => $updatedComment]);
}

// Delete comment
if (preg_match('/^\/comments\/([a-f0-9-]+)$/', $path, $matches) && $method === 'DELETE') {
    $routeHandled = true;
    $commentId = $matches[1];
    
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }
    
    $comment = $database->get('comments', '*', ['id' => $commentId]);
    if (!$comment) {
        jsonResponse(['error' => 'Comment not found'], 404);
    }
    
    if ($comment['userId'] !== $user['id'] && $user['role'] !== 'admin' && $user['role'] !== 'moderator') {
        jsonResponse(['error' => 'Forbidden'], 403);
    }
    
    // Delete associated media files
    $mediaUrls = json_decode($comment['mediaUrls'], true) ?? [];
    foreach ($mediaUrls as $filename) {
        deleteFile(MEDIA_COMMENTS . '/' . $filename);
    }
    
    $database->update('comments', ['isActive' => false], ['id' => $commentId]);
    jsonResponse(['success' => true, 'message' => 'Comment deleted']);
}
