<?php
date_default_timezone_set('Europe/Lisbon');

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
require_once __DIR__ . '/src/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$path = $cleanPath;

// PHP does not populate $_POST / $_FILES for PUT requests.
// Parse multipart/form-data PUT bodies so profile / post uploads work.
if (!function_exists('opstop_parse_multipart_put')) {
function opstop_parse_multipart_put($raw) {
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    if (!preg_match('/boundary=(.+)$/i', $contentType, $m)) {
        return;
    }
    $boundary = trim($m[1], "\"'");
    $delimiter = '--' . $boundary;
    $parts = explode($delimiter, $raw);

    foreach ($parts as $part) {
        $part = preg_replace('/^\r?\n/', '', $part);
        if ($part === '' || strpos($part, '--') === 0) {
            continue;
        }
        $part = preg_replace('/\r?\n$/', '', $part);

        $split = preg_split("/\r?\n\r?\n/", $part, 2);
        if (count($split) < 2) {
            continue;
        }
        list($headerBlock, $value) = $split;
        $value = preg_replace('/\r?\n$/', '', $value);

        if (!preg_match('/name="([^"]*)"/i', $headerBlock, $nm)) {
            continue;
        }
        $name = $nm[1];

        if (preg_match('/filename="([^"]*)"/i', $headerBlock, $fm)) {
            $filename = $fm[1];
            $mime = 'application/octet-stream';
            if (preg_match('/Content-Type:\s*([^\r\n]+)/i', $headerBlock, $tm)) {
                $mime = trim($tm[1]);
            }
            $tmp = tempnam(sys_get_temp_dir(), 'opstop_put_');
            file_put_contents($tmp, $value);
            $entry = [
                'name' => $filename,
                'type' => $mime,
                'tmp_name' => $tmp,
                'error' => UPLOAD_ERR_OK,
                'size' => strlen($value),
                '__put_parsed' => true
            ];

            if (preg_match('/^([^\[]+)\[([^\]]*)\]$/', $name, $arr)) {
                $baseName = $arr[1];
                $index = $arr[2];
                if (!isset($_FILES[$baseName]) || !is_array($_FILES[$baseName])) {
                    $_FILES[$baseName] = ['name' => [], 'type' => [], 'tmp_name' => [], 'error' => [], 'size' => []];
                }
                $i = ($index === '' || !is_numeric($index)) ? count($_FILES[$baseName]['name']) : (int)$index;
                $_FILES[$baseName]['name'][$i] = $filename;
                $_FILES[$baseName]['type'][$i] = $mime;
                $_FILES[$baseName]['tmp_name'][$i] = $tmp;
                $_FILES[$baseName]['error'][$i] = UPLOAD_ERR_OK;
                $_FILES[$baseName]['size'][$i] = strlen($value);
                $_FILES[$baseName]['__put_parsed'][$i] = true;
            } else {
                $_FILES[$name] = $entry;
            }
        } else {
            if (preg_match('/^([^\[]+)\[([^\]]*)\]$/', $name, $arr)) {
                $baseName = $arr[1];
                $index = $arr[2];
                if (!isset($_POST[$baseName]) || !is_array($_POST[$baseName])) {
                    $_POST[$baseName] = [];
                }
                if ($index === '') {
                    $_POST[$baseName][] = $value;
                } else {
                    $_POST[$baseName][is_numeric($index) ? (int)$index : $index] = $value;
                }
            } else {
                $_POST[$name] = $value;
            }
        }
    }
}
}

// Get query parameters and body
$queryParams = $_GET;
$rawInput = file_get_contents('php://input');
$body = json_decode($rawInput, true) ?? [];

if ($method === 'PUT' && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') === 0) {
    opstop_parse_multipart_put($rawInput);
    if (!empty($_POST)) {
        $body = array_merge($body, $_POST);
    }
}

// Route to appropriate handler
$routeHandled = false;

// Health check
if ($path === '/' || $path === '/health') {
    $routeHandled = true;
    
    // Ensure admin user exists (auto-create on first request)
    ensureAdminUserExists($database);
    
    jsonResponse([
        'success' => true,
        'message' => 'OPSTOP API operacional!',
        'version' => '1.0.0',
        'timestamp' => date('c')
    ]);
}

// Include route files
require_once __DIR__ . '/routes/version.php';
require_once __DIR__ . '/routes/auth.php';
require_once __DIR__ . '/routes/posts.php';
require_once __DIR__ . '/routes/reports.php';
require_once __DIR__ . '/routes/comments.php';
require_once __DIR__ . '/routes/reactions.php';
require_once __DIR__ . '/routes/users.php';
require_once __DIR__ . '/routes/messages.php';
require_once __DIR__ . '/routes/subscriptions.php';
require_once __DIR__ . '/routes/admin.php';
require_once __DIR__ . '/routes/pinnedMessages.php';
require_once __DIR__ . '/routes/ads.php';
require_once __DIR__ . '/routes/tickets.php';

// If no route handled the request
if (!$routeHandled) {
    jsonResponse(['error' => 'Route not found'], 404);
}
