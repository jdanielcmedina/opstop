<?php
// Reactions routes

// Get reactions for a post
if (preg_match('/^\/reactions\/post\/([a-f0-9-]+)$/', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    $postId = $matches[1];
    
    $user = getCurrentUser($database);
    $userId = $user ? $user['id'] : null;
    
    // Get all reactions for this post
    $reactions = $database->select('reactions', '*', [
        'AND' => [
            'targetType' => 'post',
            'targetId' => $postId,
            'isActive' => true
        ]
    ]);
    
    // Count reactions
    $counts = ['like' => 0, 'dislike' => 0];
    $userReaction = null;
    
    foreach ($reactions as $reaction) {
        $counts[$reaction['reactionType']]++;
        if ($userId && $reaction['userId'] === $userId) {
            $userReaction = $reaction['reactionType'];
        }
    }
    
    jsonResponse([
        'success' => true,
        'reactions' => [
            'counts' => $counts,
            'userReaction' => $userReaction
        ]
    ]);
}

// Get reactions for a comment
if (preg_match('/^\/reactions\/comment\/([a-f0-9-]+)$/', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    $commentId = $matches[1];
    
    $user = getCurrentUser($database);
    $userId = $user ? $user['id'] : null;
    
    // Get all reactions for this comment
    $reactions = $database->select('reactions', '*', [
        'AND' => [
            'targetType' => 'comment',
            'targetId' => $commentId,
            'isActive' => true
        ]
    ]);
    
    // Count reactions
    $counts = ['like' => 0, 'dislike' => 0];
    $userReaction = null;
    
    foreach ($reactions as $reaction) {
        $counts[$reaction['reactionType']]++;
        if ($userId && $reaction['userId'] === $userId) {
            $userReaction = $reaction['reactionType'];
        }
    }
    
    jsonResponse([
        'success' => true,
        'reactions' => [
            'counts' => $counts,
            'userReaction' => $userReaction
        ]
    ]);
}

// Create/Update/Delete reaction
if ($path === '/reactions' && $method === 'POST') {
    $routeHandled = true;
    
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
