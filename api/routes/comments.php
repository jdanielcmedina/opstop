<?php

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
use Medoo\Medoo;
use Medoo\Raw;

// ---------------------------------------------------------------------------
// Comments routes (posts model)
// ---------------------------------------------------------------------------

if (!function_exists('opstop_comment_counts')) {
function opstop_comment_counts($database, $commentIds, $currentUserId) {
    $counts = [];
    if (empty($commentIds)) {
        return $counts;
    }

    $rows = $database->select('reactions', [
        'targetId',
        'reactionType',
        'userId'
    ], [
        'AND' => [
            'targetType' => 'comment',
            'targetId' => $commentIds,
            'isActive' => true
        ]
    ]);

    foreach ($rows as $row) {
        $id = $row['targetId'];
        if (!isset($counts[$id])) {
            $counts[$id] = ['like' => 0, 'dislike' => 0, 'userReaction' => null];
        }
        if ($row['reactionType'] === 'like') {
            $counts[$id]['like']++;
        } elseif ($row['reactionType'] === 'dislike') {
            $counts[$id]['dislike']++;
        }
        if ($currentUserId && $row['userId'] === $currentUserId) {
            $counts[$id]['userReaction'] = $row['reactionType'];
        }
    }

    return $counts;
}
}

if (!function_exists('opstop_comment_payload')) {
function opstop_comment_payload($comment, $counts) {
    $id = $comment['id'];
    $like = (int)($counts[$id]['like'] ?? 0);
    $dislike = (int)($counts[$id]['dislike'] ?? 0);
    $mine = $counts[$id]['userReaction'] ?? null;

    $media = [];
    if (!empty($comment['mediaUrls'])) {
        $decoded = json_decode($comment['mediaUrls'], true);
        if (is_array($decoded)) {
            $media = opstop_normalize_media($decoded, 'comments');
        }
    }

    $username = $comment['username'] ?? null;
    $name = $comment['name'] ?? ($comment['display_name'] ?? null);
    $avatar = $comment['avatar'] ?? ($comment['photo_url'] ?? null);
    $role = $comment['role'] ?? ($comment['author_role'] ?? 'user');
    $authorName = $name ?: ($username ?: 'Anónimo');

    $profile = [
        'id' => $comment['userId'],
        'username' => $username,
        'name' => $name,
        'avatarUrl' => $avatar,
        'role' => $role
    ];

    return [
        'id' => $id,
        'postId' => $comment['postId'],
        'userId' => $comment['userId'],
        'parentCommentId' => $comment['parentCommentId'],
        'content' => $comment['content'],
        'mediaUrls' => $media,
        'imageUrl' => $media[0] ?? null,
        'isActive' => (bool)($comment['isActive'] ?? true),
        'isEdited' => (bool)($comment['isEdited'] ?? false),
        'createdAt' => $comment['createdAt'] ?? ($comment['created_at'] ?? null),
        'updatedAt' => $comment['updatedAt'] ?? null,
        'authorId' => $comment['userId'],
        'authorName' => $authorName,
        'authorPhoto' => $avatar,
        'authorRole' => $role,
        'profile' => $profile,
        'author' => [
            'id' => $comment['userId'],
            'username' => $username,
            'name' => $name,
            'avatar' => $avatar,
            'avatarUrl' => $avatar
        ],
        'reactions' => [
            'counts' => ['like' => $like, 'dislike' => $dislike],
            'userReaction' => $mine
        ],
        'reactionCounts' => ['like' => $like, 'dislike' => $dislike],
        'likeCount' => $like,
        'dislikeCount' => $dislike,
        'userReaction' => $mine,
        'replyCount' => (int)($comment['reply_count'] ?? 0),
        'reportCount' => (int)($comment['report_count'] ?? 0),
        'isReviewed' => (bool)($comment['is_reviewed'] ?? false),
        'moderationStatus' => $comment['moderation_status'] ?? 'ok'
    ];
}
}

if (!function_exists('opstop_fetch_comments')) {
function opstop_fetch_comments($database, $postId) {
    $rows = $database->select('comments', [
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
        'comments.reply_count',
        'comments.report_count',
        'comments.is_reviewed',
        'comments.moderation_status',
        'comments.author_role',
        'users.username',
        'users.name',
        'users.display_name',
        'users.avatar',
        'users.photo_url',
        'users.role'
    ], [
        'AND' => [
            'comments.postId' => $postId,
            'comments.isActive' => true
        ],
        'ORDER' => ['comments.createdAt' => 'ASC']
    ]);

    $currentUser = getCurrentUser($database);
    $counts = opstop_comment_counts($database, array_column($rows, 'id'), $currentUser['id'] ?? null);

    $comments = [];
    foreach ($rows as $row) {
        $comments[] = opstop_comment_payload($row, $counts);
    }

    return $comments;
}
}

// Get comments for a post (REST style)
if (preg_match('#^/comments/post/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'GET') {
    $routeHandled = true;
    jsonResponse(['success' => true, 'comments' => opstop_fetch_comments($database, $matches[1])]);
}

// Get comments (query string style)
if ($path === '/comments' && $method === 'GET') {
    $routeHandled = true;
    $postId = $queryParams['postId'] ?? null;
    if (!$postId) {
        jsonResponse(['error' => 'postId is required'], 400);
    }
    jsonResponse(['success' => true, 'comments' => opstop_fetch_comments($database, $postId)]);
}

// Create comment
if ($path === '/comments' && $method === 'POST') {
    $routeHandled = true;

    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $postId = $body['postId'] ?? $_POST['postId'] ?? '';
    $content = $body['content'] ?? $_POST['content'] ?? '';
    $parentCommentId = $body['parentCommentId'] ?? $_POST['parentCommentId'] ?? null;

    if (empty($postId) || trim((string)$content) === '') {
        jsonResponse(['error' => 'postId and content are required'], 400);
    }

    $post = $database->get('posts', 'id', ['id' => $postId]);
    if (!$post) {
        jsonResponse(['error' => 'Post not found'], 404);
    }

    if ($parentCommentId) {
        $parent = $database->get('comments', 'id', ['AND' => ['id' => $parentCommentId, 'postId' => $postId]]);
        if (!$parent) {
            $parentCommentId = null;
        }
    }

    // Media uploads (image / images[])
    $mediaUrls = [];
    $allowedTypes = array_merge(ALLOWED_IMAGE_TYPES, ALLOWED_VIDEO_TYPES);
    if (isset($_FILES['images']) && is_array($_FILES['images']['name'])) {
        for ($i = 0; $i < count($_FILES['images']['name']); $i++) {
            if ($_FILES['images']['error'][$i] === UPLOAD_ERR_OK) {
                $file = [
                    'name' => $_FILES['images']['name'][$i],
                    'type' => $_FILES['images']['type'][$i],
                    'tmp_name' => $_FILES['images']['tmp_name'][$i],
                    'error' => $_FILES['images']['error'][$i],
                    'size' => $_FILES['images']['size'][$i]
                ];
                $upload = uploadFile($file, MEDIA_COMMENTS, $allowedTypes);
                if (!empty($upload['success'])) {
                    $mediaUrls[] = $upload['filename'];
                }
            }
        }
    } elseif (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
        $upload = uploadFile($_FILES['image'], MEDIA_COMMENTS, $allowedTypes);
        if (!empty($upload['success'])) {
            $mediaUrls[] = $upload['filename'];
        }
    }

    $commentId = generateUuid();
    $displayName = $user['name'] ?? ($user['display_name'] ?? ($user['username'] ?? 'Anónimo'));
    $avatar = $user['avatar'] ?? ($user['photo_url'] ?? null);

    $database->insert('comments', [
        'id' => $commentId,
        'postId' => $postId,
        'userId' => $user['id'],
        'parentCommentId' => $parentCommentId,
        'content' => trim((string)$content),
        'mediaUrls' => json_encode($mediaUrls),
        'isActive' => 1,
        'isEdited' => 0,
        'author_id' => $user['id'],
        'author_name' => $displayName,
        'author_photo' => $avatar,
        'author_role' => $user['role'] ?? 'user',
        'reply_count' => 0,
        'report_count' => 0,
        'moderation_status' => 'ok'
    ]);

    if ($parentCommentId) {
        $database->update('comments', ['reply_count' => Medoo::raw('reply_count + 1')], ['id' => $parentCommentId]);
    }

    $row = $database->get('comments', [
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
        'comments.reply_count',
        'comments.report_count',
        'comments.is_reviewed',
        'comments.moderation_status',
        'comments.author_role',
        'users.username',
        'users.name',
        'users.display_name',
        'users.avatar',
        'users.photo_url',
        'users.role'
    ], ['comments.id' => $commentId]);

    jsonResponse(['success' => true, 'comment' => opstop_comment_payload($row, [])], 201);
}

// Update comment
if (preg_match('#^/comments/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'PUT') {
    $routeHandled = true;

    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $comment = $database->get('comments', '*', ['id' => $matches[1]]);
    if (!$comment) {
        jsonResponse(['error' => 'Comment not found'], 404);
    }

    if ($comment['userId'] !== $user['id'] && !in_array($user['role'], ['admin', 'moderator'], true)) {
        jsonResponse(['error' => 'Forbidden'], 403);
    }

    $content = $body['content'] ?? $_POST['content'] ?? null;
    if ($content === null || trim((string)$content) === '') {
        jsonResponse(['error' => 'Content is required'], 400);
    }

    $database->update('comments', [
        'content' => trim((string)$content),
        'isEdited' => 1,
        'updatedAt' => date('Y-m-d H:i:s')
    ], ['id' => $matches[1]]);

    $comments = opstop_fetch_comments($database, $comment['postId']);
    $updated = null;
    foreach ($comments as $item) {
        if ($item['id'] === $matches[1]) {
            $updated = $item;
            break;
        }
    }

    jsonResponse(['success' => true, 'comment' => $updated]);
}

// Delete comment (soft delete)
if (preg_match('#^/comments/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'DELETE') {
    $routeHandled = true;

    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $comment = $database->get('comments', '*', ['id' => $matches[1]]);
    if (!$comment) {
        jsonResponse(['error' => 'Comment not found'], 404);
    }

    if ($comment['userId'] !== $user['id'] && !in_array($user['role'], ['admin', 'moderator'], true)) {
        jsonResponse(['error' => 'Forbidden'], 403);
    }

    $media = [];
    if (!empty($comment['mediaUrls'])) {
        $decoded = json_decode($comment['mediaUrls'], true);
        if (is_array($decoded)) {
            $media = $decoded;
        }
    }
    foreach ($media as $filename) {
        deleteFile(MEDIA_COMMENTS . '/' . $filename);
    }

    $database->update('comments', ['isActive' => 0], ['id' => $matches[1]]);
    if (!empty($comment['parentCommentId'])) {
        $database->update('comments', ['reply_count' => Medoo::raw('GREATEST(reply_count - 1, 0)')], ['id' => $comment['parentCommentId']]);
    }

    jsonResponse(['success' => true, 'message' => 'Comment deleted']);
}
