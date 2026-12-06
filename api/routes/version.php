<?php
// Public app version for PWA / installed-app force updates (no auth)

if ($path === '/version' && $method === 'GET') {
    $routeHandled = true;

    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    header('Expires: 0');

    $candidates = [
        dirname(__DIR__, 2) . '/version.json',
        dirname(__DIR__) . '/../version.json',
        '/home/opstop/htdocs/opstop.org/version.json',
    ];

    foreach ($candidates as $file) {
        if (is_readable($file)) {
            $raw = file_get_contents($file);
            $data = json_decode($raw, true);
            if (is_array($data)) {
                jsonResponse($data);
            }
        }
    }

    jsonResponse([
        'version' => 'unknown',
        'force' => false,
        'message' => 'version.json em falta',
        'builtAt' => null,
    ]);
}
