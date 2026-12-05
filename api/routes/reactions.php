<?php

// Build the aggregate reaction payload expected by the frontend:
// { counts: {like, dislike}, userReaction, ... }
if (!function_exists('opstop_reaction_summary')) {
function opstop_reaction_summary($database, $targetType, $targetId, $currentUserId = null) {
    $like = 0;
    $dislike = 0;
    $mine = null;
    $users = [];

    try {
        $rows = $database->select('reactions', '*', [
            'AND' => [
                'targetType' => $targetType,
                'targetId' => $targetId,
                'isActive' => true
            ]
        ]);

        foreach ($rows as $row) {
            if (($row['reactionType'] ?? '') === 'like') {
                $like++;
            } elseif (($row['reactionType'] ?? '') === 'dislike') {
                $dislike++;
            }
            if ($currentUserId && ($row['userId'] ?? null) === $currentUserId) {
                $mine = $row['reactionType'];
            }
            $users[] = $row['userId'];
        }
    } catch (Throwable $e) {
        error_log('[REACTIONS_SUMMARY] ' . $e->getMessage());
    }

    return [
        'counts' => ['like' => $like, 'dislike' => $dislike],
        'total' => $like + $dislike,
        'userReaction' => $mine,
        'likeCount' => $like,
        'dislikeCount' => $dislike,
        'users' => $users
    ];
}
}

// Get reactions for a comment
if (preg_match('#^/reactions/comment/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'GET') {
    $routeHandled = true;

    $user = getCurrentUser($database);
    $summary = opstop_reaction_summary($database, 'comment', $matches[1], $user['id'] ?? null);

    jsonResponse(['success' => true, 'reactions' => $summary]);
}

// Get reactions for a post
if (preg_match('#^/reactions/post/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'GET') {
    $routeHandled = true;

    $user = getCurrentUser($database);
    $summary = opstop_reaction_summary($database, 'post', $matches[1], $user['id'] ?? null);

    jsonResponse(['success' => true, 'reactions' => $summary]);
}

// Create / update / toggle reaction
if ($path === '/reactions' && $method === 'POST') {
    $routeHandled = true;

    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $targetType = $body['targetType'] ?? $_POST['targetType'] ?? '';
    $targetId = $body['targetId'] ?? $_POST['targetId'] ?? '';
    $reactionType = $body['reactionType'] ?? $_POST['reactionType'] ?? '';

    if (empty($targetType) || empty($targetId) || empty($reactionType)) {
        jsonResponse(['error' => 'targetType, targetId and reactionType are required'], 400);
    }

    if (!in_array($targetType, ['post', 'comment'], true) || !in_array($reactionType, ['like', 'dislike'], true)) {
        jsonResponse(['error' => 'Invalid targetType or reactionType'], 400);
    }

    $database->pdo->beginTransaction();
    try {
        $action = 'created';
        $reaction = null;
        $reactionId = null;

        // Same active reaction exists -> toggle it off
        $sameActive = $database->get('reactions', '*', [
            'AND' => [
                'userId' => $user['id'],
                'targetType' => $targetType,
                'targetId' => $targetId,
                'reactionType' => $reactionType,
                'isActive' => true
            ]
        ]);

        if ($sameActive) {
            $database->update('reactions', ['isActive' => false], ['id' => $sameActive['id']]);
            $reaction = $database->get('reactions', '*', ['id' => $sameActive['id']]);
            $reactionId = $sameActive['id'];
            $action = 'removed';
        } else {
            // Deactivate any other active reaction on this target
            $database->update('reactions', ['isActive' => false], [
                'AND' => [
                    'userId' => $user['id'],
                    'targetType' => $targetType,
                    'targetId' => $targetId,
                    'isActive' => true
                ]
            ]);

            // Reactivate an existing inactive reaction of the same type
            $existing = $database->get('reactions', '*', [
                'AND' => [
                    'userId' => $user['id'],
                    'targetType' => $targetType,
                    'targetId' => $targetId,
                    'reactionType' => $reactionType,
                    'isActive' => false
                ]
            ]);

            if ($existing) {
                $database->update('reactions', ['isActive' => true], ['id' => $existing['id']]);
                $reaction = $database->get('reactions', '*', ['id' => $existing['id']]);
                $reactionId = $existing['id'];
                $action = 'updated';
            } else {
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
                $action = 'created';
            }
        }

        $database->pdo->commit();

        $summary = opstop_reaction_summary($database, $targetType, $targetId, $user['id']);

        jsonResponse([
            'success' => true,
            'action' => $action,
            'reactionId' => $reactionId,
            'reactionType' => $reactionType,
            'targetType' => $targetType,
            'targetId' => $targetId,
            'reaction' => $reaction,
            'reactions' => $summary
        ], $action === 'created' ? 201 : 200);
    } catch (Throwable $e) {
        if ($database->pdo->inTransaction()) {
            $database->pdo->rollBack();
        }
        error_log('[REACTIONS_POST] ' . $e->getMessage());
        jsonResponse(['error' => 'Failed to update reaction'], 500);
    }
}
