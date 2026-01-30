<?php
// Error handling - catch all errors and return JSON
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);

// Set error handler to return JSON on fatal errors
register_shutdown_function(function() {
    $error = error_get_last();
    if ($error !== NULL && in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'error' => 'Internal server error'], JSON_UNESCAPED_UNICODE);
        exit;
    }
});

// If accessing the directory root (/api/ or /api), serve index.html
$requestUri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$cleanPath = rtrim(str_replace('/api', '', $requestUri), '/') ?: '/';

// Serve index.html if accessing root with GET and no query parameters
if ($cleanPath === '/' && $_SERVER['REQUEST_METHOD'] === 'GET' && empty($_GET)) {
    $indexHtml = __DIR__ . '/index.html';
    if (file_exists($indexHtml)) {
        header('Content-Type: text/html; charset=UTF-8');
        readfile($indexHtml);
        exit;
    }
}

require_once '/home/opstop/config/opstop.org/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$path = $cleanPath;

// Get query parameters and body
$queryParams = $_GET;
$body = json_decode(file_get_contents('php://input'), true) ?? [];

// Route to appropriate handler
$routeHandled = false;

// Health check
if ($path === '/' || $path === '/health') {
    $routeHandled = true;
    jsonResponse([
        'success' => true,
        'message' => 'OPSTOP API operacional!',
        'version' => '1.0.0',
        'timestamp' => date('c')
    ]);
}

// Include route files
require_once __DIR__ . '/routes/auth.php';
require_once __DIR__ . '/routes/posts.php';
require_once __DIR__ . '/routes/comments.php';
require_once __DIR__ . '/routes/reactions.php';
require_once __DIR__ . '/routes/users.php';
require_once __DIR__ . '/routes/messages.php';
require_once __DIR__ . '/routes/pinnedMessages.php';
require_once __DIR__ . '/routes/ads.php';

// If no route handled the request
if (!$routeHandled) {
    jsonResponse(['error' => 'Route not found'], 404);
}
