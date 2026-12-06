<?php
use Medoo\Medoo;

// ---------------------------------------------------------------------------
// Ads / Sponsors routes (real schema: image_url, link, target, placement, active)
// ---------------------------------------------------------------------------

if (!function_exists('opstop_ad_payload')) {
function opstop_ad_payload($ad) {
    $target = $ad['target'] ?? 'national';
    $district = $ad['district'] ?? null;
    $placement = $ad['placement'] ?? null;
    $active = (bool)($ad['active'] ?? false);

    return [
        'id' => $ad['id'],
        'title' => $ad['title'],
        'body' => $ad['description'],
        'description' => $ad['description'],
        'imageUrl' => $ad['image_url'],
        'image_url' => $ad['image_url'],
        'targetUrl' => $ad['link'],
        'linkUrl' => $ad['link'],
        'link' => $ad['link'],
        'type' => $target,
        'target' => $target,
        'placement' => $placement,
        'position' => $placement,
        'district' => $district,
        'districts' => ($target === 'national' || empty($district)) ? [] : [$district],
        'isNational' => $target === 'national',
        'isActive' => $active,
        'active' => $active ? 1 : 0,
        'views' => (int)($ad['views'] ?? 0),
        'clicks' => (int)($ad['clicks'] ?? 0),
        'impressions' => (int)($ad['views'] ?? 0),
        'createdAt' => $ad['created_at'] ?? null,
        'created_at' => $ad['created_at'] ?? null
    ];
}
}

if (!function_exists('opstop_require_admin')) {
function opstop_require_admin($user) {
    if (!$user || $user['role'] !== 'admin') {
        jsonResponse(['error' => 'Forbidden'], 403);
    }
}
}

// Get ads (by placement and optional district targeting)
if (($path === '/ads' || $path === '/sponsors') && $method === 'GET') {
    $routeHandled = true;

    $placement = $queryParams['placement'] ?? ($queryParams['position'] ?? null);
    $districtsParam = $queryParams['districts'] ?? ($queryParams['district'] ?? '');
    $limit = min(max((int)($queryParams['limit'] ?? 5), 1), 50);

    $districts = array_values(array_filter(array_map('trim', explode(',', (string)$districtsParam))));

    $where = ['active' => 1];
    if ($placement && in_array($placement, ['sidebar', 'feed'], true)) {
        $where['placement'] = $placement;
    }

    $ads = $database->select('ads', '*', array_merge($where, [
        'ORDER' => ['created_at' => 'DESC'],
        'LIMIT' => $limit
    ]));

    $filtered = [];
    foreach ($ads as $ad) {
        $isNational = ($ad['target'] ?? 'national') === 'national';
        $adDistrict = $ad['district'] ?? null;
        $eligible = $isNational || empty($districts) || empty($adDistrict) || in_array($adDistrict, $districts, true);
        if ($eligible) {
            $filtered[] = opstop_ad_payload($ad);
        }
    }

    jsonResponse(['success' => true, 'ads' => $filtered]);
}

// Create ad (admin)
if ($path === '/ads' && $method === 'POST') {
    $routeHandled = true;

    opstop_require_admin(getCurrentUser($database));

    $title = trim((string)($body['title'] ?? $_POST['title'] ?? ''));
    if ($title === '') {
        jsonResponse(['error' => 'Title is required'], 400);
    }

    $imageUrl = trim((string)($body['imageUrl'] ?? $body['image_url'] ?? $_POST['imageUrl'] ?? $_POST['image_url'] ?? ''));
    if (isset($_FILES['image']) && ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_OK) {
        $upload = uploadFile($_FILES['image'], MEDIA_ADS, ALLOWED_IMAGE_TYPES);
        if (!empty($upload['success'])) {
            $imageUrl = $upload['url'];
        }
    }

    $target = $body['target'] ?? $body['type'] ?? $_POST['target'] ?? $_POST['type'] ?? 'national';
    if (!in_array($target, ['national', 'district'], true)) {
        $target = 'national';
    }

    $placement = $body['placement'] ?? $body['position'] ?? $_POST['placement'] ?? $_POST['position'] ?? 'sidebar';
    if (!in_array($placement, ['sidebar', 'feed'], true)) {
        $placement = 'sidebar';
    }

    $adId = generateUuid();
    $database->insert('ads', [
        'id' => $adId,
        'title' => $title,
        'description' => $body['description'] ?? $body['body'] ?? $_POST['description'] ?? $_POST['body'] ?? '',
        'image_url' => $imageUrl,
        'link' => $body['targetUrl'] ?? $body['linkUrl'] ?? $body['link'] ?? $_POST['targetUrl'] ?? $_POST['link'] ?? '',
        'target' => $target,
        'district' => $target === 'district' ? ($body['district'] ?? $_POST['district'] ?? null) : null,
        'placement' => $placement,
        'active' => 1,
        'views' => 0,
        'clicks' => 0
    ]);

    $ad = $database->get('ads', '*', ['id' => $adId]);
    jsonResponse(['success' => true, 'ad' => opstop_ad_payload($ad)], 201);
}

// Update ad (admin)
if (preg_match('#^/ads/([A-Za-z0-9_-]+)$#', $path, $matches) && in_array($method, ['PUT', 'PATCH'], true)) {
    $routeHandled = true;

    opstop_require_admin(getCurrentUser($database));

    $ad = $database->get('ads', '*', ['id' => $matches[1]]);
    if (!$ad) {
        jsonResponse(['error' => 'Ad not found'], 404);
    }

    $update = [];
    if (isset($body['title'])) $update['title'] = trim((string)$body['title']);
    if (isset($body['description']) || isset($body['body'])) $update['description'] = $body['description'] ?? $body['body'];
    if (isset($body['imageUrl']) || isset($body['image_url'])) $update['image_url'] = $body['imageUrl'] ?? $body['image_url'];
    if (isset($body['targetUrl']) || isset($body['linkUrl']) || isset($body['link'])) $update['link'] = $body['targetUrl'] ?? $body['linkUrl'] ?? $body['link'];
    if (isset($body['target']) || isset($body['type'])) {
        $value = $body['target'] ?? $body['type'];
        if (in_array($value, ['national', 'district'], true)) $update['target'] = $value;
    }
    if (array_key_exists('district', $body)) $update['district'] = $body['district'];
    if (isset($body['placement']) || isset($body['position'])) {
        $value = $body['placement'] ?? $body['position'];
        if (in_array($value, ['sidebar', 'feed'], true)) $update['placement'] = $value;
    }
    if (isset($body['active']) || isset($body['isActive'])) $update['active'] = (int)(bool)($body['active'] ?? $body['isActive']);

    if (empty($update)) {
        jsonResponse(['error' => 'No data to update'], 400);
    }

    $database->update('ads', $update, ['id' => $matches[1]]);
    $updated = $database->get('ads', '*', ['id' => $matches[1]]);

    jsonResponse(['success' => true, 'ad' => opstop_ad_payload($updated)]);
}

// Delete / deactivate ad (admin)
if (preg_match('#^/ads/([A-Za-z0-9_-]+)$#', $path, $matches) && $method === 'DELETE') {
    $routeHandled = true;

    opstop_require_admin(getCurrentUser($database));

    $ad = $database->get('ads', 'id', ['id' => $matches[1]]);
    if (!$ad) {
        jsonResponse(['error' => 'Ad not found'], 404);
    }

    $database->update('ads', ['active' => 0], ['id' => $matches[1]]);
    jsonResponse(['success' => true, 'message' => 'Ad deactivated']);
}

// Track ad events (impression or click)
if (preg_match('#^/(ads|sponsors)/([A-Za-z0-9_-]+)/track$#', $path, $matches) && $method === 'POST') {
    $routeHandled = true;

    $adId = $matches[2];
    $type = $body['type'] ?? $_POST['type'] ?? null;

    if (!in_array($type, ['impression', 'click'], true)) {
        jsonResponse(['error' => 'Invalid type'], 400);
    }

    $ad = $database->get('ads', 'id', ['id' => $adId]);
    if ($ad) {
        if ($type === 'impression') {
            $database->update('ads', ['views' => Medoo::raw('views + 1')], ['id' => $adId]);
        } else {
            $database->update('ads', ['clicks' => Medoo::raw('clicks + 1')], ['id' => $adId]);
        }
    }

    jsonResponse(['success' => true]);
}

// Ads metrics (admin dashboard)
if (($path === '/ads/metrics' || $path === '/sponsors/metrics') && $method === 'GET') {
    $routeHandled = true;

    opstop_require_admin(getCurrentUser($database));

    $ads = $database->select('ads', '*', ['ORDER' => ['created_at' => 'DESC']]);
    $result = [];
    foreach ($ads as $ad) {
        $result[] = opstop_ad_payload($ad);
    }

    jsonResponse(['success' => true, 'ads' => $result]);
}
