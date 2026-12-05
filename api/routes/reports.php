<?php
use Medoo\Medoo;

// ---------------------------------------------------------------------------
// Reports (flags) routes
// ---------------------------------------------------------------------------

// Create report / flag
if ($path === '/reports' && $method === 'POST') {
    $routeHandled = true;

    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => 'Unauthorized'], 401);
    }

    $targetType = $body['targetType'] ?? $_POST['targetType'] ?? '';
    $targetId = $body['targetId'] ?? $_POST['targetId'] ?? '';
    $reason = trim((string)($body['reason'] ?? $_POST['reason'] ?? ''));
    $description = $body['description'] ?? $_POST['description'] ?? null;

    if (!in_array($targetType, ['post', 'comment', 'alert'], true)) {
        jsonResponse(['error' => 'Invalid targetType'], 400);
    }
    if (empty($targetId)) {
        jsonResponse(['error' => 'targetId is required'], 400);
    }
    if ($reason === '') {
        $reason = 'outro';
    }

    // Avoid duplicate pending reports from the same reporter for the same target
    $existing = $database->get('reports', 'id', [
        'AND' => [
            'target_type' => $targetType,
            'target_id' => $targetId,
            'reporter_id' => $user['id'],
            'status' => 'pending'
        ]
    ]);

    if ($existing) {
        $database->update('reports', [
            'reason' => $reason,
            'description' => $description
        ], ['id' => $existing]);
        jsonResponse(['success' => true, 'id' => $existing, 'message' => 'Report updated']);
    }

    $reportId = generateUuid();
    $database->insert('reports', [
        'id' => $reportId,
        'target_id' => $targetId,
        'target_type' => $targetType,
        'reporter_id' => $user['id'],
        'reason' => $reason,
        'description' => $description,
        'status' => 'pending'
    ]);

    if ($targetType === 'comment') {
        $database->update('comments', ['report_count' => Medoo::raw('report_count + 1')], ['id' => $targetId]);
    }

    jsonResponse(['success' => true, 'id' => $reportId], 201);
}

// List reports (admin / moderator dashboard)
if ($path === '/reports' && $method === 'GET') {
    $routeHandled = true;

    $user = getCurrentUser($database);
    if (!$user || !in_array($user['role'], ['admin', 'moderator'], true)) {
        jsonResponse(['error' => 'Forbidden'], 403);
    }

    $status = $queryParams['status'] ?? null;
    $limit = min((int)($queryParams['limit'] ?? 50), 200);
    $offset = max((int)($queryParams['offset'] ?? 0), 0);

    $where = [];
    if ($status && in_array($status, ['pending', 'resolved', 'dismissed'], true)) {
        $where['status'] = $status;
    }

    $rows = $database->select('reports', [
        '[>]users' => ['reporter_id' => 'id']
    ], [
        'reports.id',
        'reports.target_id',
        'reports.target_type',
        'reports.reporter_id',
        'reports.reason',
        'reports.description',
        'reports.status',
        'reports.created_at',
        'users.username AS reporter_username',
        'users.name AS reporter_name'
    ], array_merge($where, [
        'ORDER' => ['reports.created_at' => 'DESC'],
        'LIMIT' => [$offset, $limit]
    ]));

    $reports = [];
    foreach ($rows as $row) {
        $preview = null;
        if ($row['target_type'] === 'comment') {
            $preview = $database->get('comments', 'content', ['id' => $row['target_id']]);
        } elseif ($row['target_type'] === 'post') {
            $preview = $database->get('posts', 'description', ['id' => $row['target_id']]);
        } elseif ($row['target_type'] === 'alert') {
            $preview = $database->get('alerts', 'description', ['id' => $row['target_id']]);
        }

        $reports[] = [
            'id' => $row['id'],
            'targetId' => $row['target_id'],
            'targetType' => $row['target_type'],
            'reporterId' => $row['reporter_id'],
            'reporterUsername' => $row['reporter_username'] ?? null,
            'reporterName' => $row['reporter_name'] ?? null,
            'reason' => $row['reason'],
            'description' => $row['description'],
            'status' => $row['status'],
            'createdAt' => $row['created_at'],
            'targetPreview' => is_string($preview) ? mb_substr($preview, 0, 200) : null,
            // snake_case aliases
            'target_id' => $row['target_id'],
            'target_type' => $row['target_type'],
            'reporter_id' => $row['reporter_id'],
            'created_at' => $row['created_at']
        ];
    }

    jsonResponse(['success' => true, 'reports' => $reports]);
}

// Resolve / dismiss a report
if (preg_match('#^/reports/([A-Za-z0-9_-]+)$#', $path, $matches) && in_array($method, ['PUT', 'PATCH'], true)) {
    $routeHandled = true;

    $user = getCurrentUser($database);
    if (!$user || !in_array($user['role'], ['admin', 'moderator'], true)) {
        jsonResponse(['error' => 'Forbidden'], 403);
    }

    $status = $body['status'] ?? '';
    if (!in_array($status, ['resolved', 'dismissed', 'pending'], true)) {
        jsonResponse(['error' => 'Invalid status'], 400);
    }

    $report = $database->get('reports', '*', ['id' => $matches[1]]);
    if (!$report) {
        jsonResponse(['error' => 'Report not found'], 404);
    }

    $database->update('reports', [
        'status' => $status,
        'updated_at' => date('Y-m-d H:i:s')
    ], ['id' => $matches[1]]);

    jsonResponse(['success' => true, 'id' => $matches[1], 'status' => $status]);
}
