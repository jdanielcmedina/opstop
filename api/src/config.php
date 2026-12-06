<?php
require_once __DIR__ . '/../vendor/autoload.php';

use Dotenv\Dotenv;
use Medoo\Medoo;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

// Load environment variables
$dotenv = Dotenv::createImmutable(dirname(__DIR__));
$dotenv->load();

// Database connection
$database = new Medoo([
    'database_type' => 'mysql',
    'database_name' => $_ENV['DB_NAME'] ?? 'opstop',
    'server' => $_ENV['DB_HOST'] ?? 'localhost',
    'username' => $_ENV['DB_USER'] ?? 'root',
    'password' => $_ENV['DB_PASSWORD'] ?? '',
    'charset' => 'utf8mb4',
    'port' => $_ENV['DB_PORT'] ?? 3306,
    'option' => [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
    ]
]);

// JWT Configuration
define('JWT_SECRET', $_ENV['JWT_SECRET'] ?? 'your-secret-key-change-this');
define('JWT_ALGORITHM', 'HS256');
// Default ~180 days so sessions stay active as long as practical
if (!defined('JWT_EXPIRATION')) {
    define('JWT_EXPIRATION', (int) ($_ENV['JWT_EXPIRATION'] ?? getenv('JWT_EXPIRATION') ?: 15552000));
}

// Media paths (relative to opstop.org root)
// __DIR__ is /home/opstop/htdocs/opstop.org/api/src
// So we need to go up 2 levels to reach opstop.org root
define('MEDIA_ROOT', dirname(dirname(__DIR__)) . '/media');
define('MEDIA_POSTS', MEDIA_ROOT . '/posts');
define('MEDIA_AVATARS', MEDIA_ROOT . '/avatars');
define('MEDIA_ADS', MEDIA_ROOT . '/ads');
define('MEDIA_COMMENTS', MEDIA_ROOT . '/comments');

// Base URL for media files
define('MEDIA_BASE_URL', $_ENV['MEDIA_BASE_URL'] ?? '/media');

// Google OAuth
define('GOOGLE_CLIENT_ID', $_ENV['GOOGLE_CLIENT_ID'] ?? '');
define('GOOGLE_CLIENT_SECRET', $_ENV['GOOGLE_CLIENT_SECRET'] ?? '');

// Facebook OAuth
define('FACEBOOK_APP_ID', $_ENV['FACEBOOK_APP_ID'] ?? '');
define('FACEBOOK_APP_SECRET', $_ENV['FACEBOOK_APP_SECRET'] ?? '');

// Facebook OAuth
define('FACEBOOK_APP_ID', $_ENV['FACEBOOK_APP_ID'] ?? '');
define('FACEBOOK_APP_SECRET', $_ENV['FACEBOOK_APP_SECRET'] ?? '');

// URLs
define('FRONTEND_URL', $_ENV['FRONTEND_URL'] ?? 'https://opstop.org');
define('BACKEND_URL', $_ENV['BACKEND_URL'] ?? 'https://opstop.org');
define('API_PREFIX', $_ENV['API_PREFIX'] ?? '/api');

// Cloudflare Email Sending Worker (preferred)
define('CF_EMAIL_WORKER_URL', $_ENV['CF_EMAIL_WORKER_URL'] ?? '');
define('CF_EMAIL_WORKER_SECRET', $_ENV['CF_EMAIL_WORKER_SECRET'] ?? '');

// SMTP Configuration (fallback only)
define('SMTP_HOST', $_ENV['SMTP_HOST'] ?? '');
define('SMTP_PORT', $_ENV['SMTP_PORT'] ?? 587);
define('SMTP_USER', $_ENV['SMTP_USER'] ?? '');
define('SMTP_PASSWORD', $_ENV['SMTP_PASSWORD'] ?? '');
define('SMTP_FROM', $_ENV['SMTP_FROM'] ?? ($_ENV['EMAIL_FROM'] ?? 'noreply@opstop.org'));
define('SMTP_FROM_NAME', $_ENV['SMTP_FROM_NAME'] ?? ($_ENV['EMAIL_FROM_NAME'] ?? 'OPSTOP'));

// Upload settings
define('MAX_UPLOAD_SIZE', $_ENV['MAX_UPLOAD_SIZE'] ?? 50 * 1024 * 1024); // 50MB
define('ALLOWED_IMAGE_TYPES', ['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
define('ALLOWED_VIDEO_TYPES', ['video/mp4', 'video/webm', 'video/quicktime']);

// Helper function to generate JWT token
if (!function_exists('generateToken')) {
function generateToken($userId, $email, $role = 'user') {
    $issuedAt = time();
    $expirationTime = $issuedAt + JWT_EXPIRATION;
    
    $payload = [
        'userId' => $userId,
        'email' => $email,
        'role' => $role,
        'iat' => $issuedAt,
        'exp' => $expirationTime
    ];
    
    return JWT::encode($payload, JWT_SECRET, JWT_ALGORITHM);
}
}

// Helper function to verify JWT token
if (!function_exists('verifyToken')) {
function verifyToken($token) {
    try {
        $decoded = JWT::decode($token, new Key(JWT_SECRET, JWT_ALGORITHM));
        return (array) $decoded;
    } catch (Exception $e) {
        return null;
    }
}
}

if (!function_exists('opstop_client_ip')) {
function opstop_client_ip(): string {
    $candidates = [
        $_SERVER['HTTP_CF_CONNECTING_IP'] ?? '',
        $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '',
        $_SERVER['HTTP_X_REAL_IP'] ?? '',
        $_SERVER['REMOTE_ADDR'] ?? '',
    ];
    foreach ($candidates as $raw) {
        if ($raw === '') continue;
        $ip = trim(explode(',', $raw)[0]);
        if (filter_var($ip, FILTER_VALIDATE_IP)) {
            return $ip;
        }
    }
    return '';
}
}

if (!function_exists('opstop_client_ua')) {
function opstop_client_ua(): string {
    return substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 512);
}
}

if (!function_exists('opstop_record_login')) {
function opstop_record_login($database, array $user): void {
    $now = (new DateTimeImmutable('now'))->format('Y-m-d H:i:s.v');
    $ip = opstop_client_ip();
    $ua = opstop_client_ua();
    try {
        $database->insert('login_logs', [
            'id' => generateUuid(),
            'user_id' => $user['id'],
            'email' => $user['email'] ?? '',
            'ip' => $ip !== '' ? $ip : null,
            'user_agent' => $ua !== '' ? $ua : null,
            'geo' => null,
            'created_at' => $now,
        ]);
    } catch (Throwable $e) {
        error_log('[LOGIN_LOG] ' . $e->getMessage());
    }
    try {
        $database->update('users', [
            'last_login_at' => $now,
            'last_login_ip' => $ip !== '' ? $ip : null,
            'last_seen_at' => $now,
            'last_user_agent' => $ua !== '' ? $ua : null,
        ], ['id' => $user['id']]);
    } catch (Throwable $e) {
        error_log('[LOGIN_TOUCH] ' . $e->getMessage());
    }
}
}

if (!function_exists('opstop_touch_last_seen')) {
function opstop_touch_last_seen($database, string $userId): void {
    static $lastTouch = [];
    $nowTs = time();
    // Throttle writes: at most once per 5 minutes per process/user
    if (isset($lastTouch[$userId]) && ($nowTs - $lastTouch[$userId]) < 300) {
        return;
    }
    $lastTouch[$userId] = $nowTs;
    try {
        $database->update('users', [
            'last_seen_at' => (new DateTimeImmutable('now'))->format('Y-m-d H:i:s.v'),
            'last_user_agent' => opstop_client_ua() ?: null,
        ], ['id' => $userId]);
    } catch (Throwable $e) {
        // ignore
    }
}
}

if (!function_exists('opstop_request_bearer_token')) {
function opstop_request_bearer_token(): string {
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    if ($authHeader === '' && isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $authHeader = (string) $_SERVER['HTTP_AUTHORIZATION'];
    }
    if ($authHeader !== '' && preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
        return trim((string) $matches[1]);
    }
    return '';
}
}

if (!function_exists('opstop_session_cookie_name')) {
function opstop_session_cookie_name(): string {
    return 'opstop_session';
}
}

if (!function_exists('opstop_is_https_request')) {
function opstop_is_https_request(): bool {
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        return true;
    }
    $proto = strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
    if ($proto === 'https') {
        return true;
    }
    $cfVisitor = (string) ($_SERVER['HTTP_CF_VISITOR'] ?? '');
    if ($cfVisitor !== '' && stripos($cfVisitor, 'https') !== false) {
        return true;
    }
    // Production host is always HTTPS at the edge
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    return $host === 'opstop.org' || $host === 'www.opstop.org';
}
}

if (!function_exists('opstop_set_session_cookie')) {
function opstop_set_session_cookie(string $jwt): void {
    $secure = opstop_is_https_request();
    // Always mark Secure on public host — edge is HTTPS even if origin is plain HTTP
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    if ($host === 'opstop.org' || $host === 'www.opstop.org') {
        $secure = true;
    }
    $params = [
        'expires' => time() + (defined('JWT_EXPIRATION') ? (int) JWT_EXPIRATION : 15552000),
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ];
    setcookie(opstop_session_cookie_name(), $jwt, $params);
    $_COOKIE[opstop_session_cookie_name()] = $jwt;
}
}

if (!function_exists('opstop_clear_session_cookie')) {
function opstop_clear_session_cookie(): void {
    $secure = opstop_is_https_request();
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    if ($host === 'opstop.org' || $host === 'www.opstop.org') {
        $secure = true;
    }
    $params = [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ];
    setcookie(opstop_session_cookie_name(), '', $params);
    unset($_COOKIE[opstop_session_cookie_name()]);
}
}

// Helper function to get current user from request
if (!function_exists('getCurrentUser')) {
function getCurrentUser($database) {
    $token = opstop_request_bearer_token();
    if ($token === '') {
        $token = trim((string) ($_COOKIE[opstop_session_cookie_name()] ?? ''));
    }
    if ($token === '') {
        return null;
    }

    $payload = verifyToken($token);
    if (!$payload || empty($payload['userId'])) {
        return null;
    }
    // Reject magic-link JWTs used as session tokens
    if (($payload['typ'] ?? '') === 'magic') {
        return null;
    }

    $user = $database->get('users', '*', ['id' => $payload['userId']]);
    if ($user && empty($user['is_banned'])) {
        opstop_touch_last_seen($database, $user['id']);
    }
    return $user ?: null;
}
}

// Helper function to send JSON response
if (!function_exists('jsonResponse')) {
function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
}

// Helper function to generate UUID
if (!function_exists('generateUuid')) {
function generateUuid() {
    return sprintf(
        '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        mt_rand(0, 0xffff), mt_rand(0, 0xffff),
        mt_rand(0, 0xffff),
        mt_rand(0, 0x0fff) | 0x4000,
        mt_rand(0, 0x3fff) | 0x8000,
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
    );
}
}

// Helper function to generate unique filename (MD5 + timestamp, max 36 chars)
if (!function_exists('generateFileName')) {
function generateFileName($originalName, $prefix = '') {
    $extension = pathinfo($originalName, PATHINFO_EXTENSION);
    $hash = md5($originalName . time() . uniqid());
    $timestamp = substr(time(), -3); // Last 3 digits of timestamp
    $filename = $hash . '_' . $timestamp . '.' . $extension;
    // Ensure max 36 chars (32 hash + 1 underscore + 3 timestamp + extension)
    if (strlen($filename) > 36) {
        $filename = substr($hash, 0, 32 - strlen($extension) - 4) . '_' . $timestamp . '.' . $extension;
    }
    return $filename;
}
}

// Helper function to upload file
if (!function_exists('uploadFile')) {
function uploadFile($file, $destination, $allowedTypes = null) {
    $isParsedPut = !empty($file['__put_parsed']);
    if (!isset($file['tmp_name']) || (!$isParsedPut && !is_uploaded_file($file['tmp_name']))) {
        return ['success' => false, 'error' => 'No file uploaded'];
    }
    
    if ($file['error'] !== UPLOAD_ERR_OK) {
        return ['success' => false, 'error' => 'Upload error: ' . $file['error']];
    }
    
    if ($file['size'] > MAX_UPLOAD_SIZE) {
        return ['success' => false, 'error' => 'File too large'];
    }
    
    $mimeType = mime_content_type($file['tmp_name']);
    
    if ($allowedTypes && !in_array($mimeType, $allowedTypes)) {
        return ['success' => false, 'error' => 'File type not allowed'];
    }
    
    $filename = generateFileName($file['name']);
    $filepath = $destination . '/' . $filename;
    
    if (!is_dir($destination)) {
        mkdir($destination, 0755, true);
    }
    
    $moved = $isParsedPut ? rename($file['tmp_name'], $filepath) : move_uploaded_file($file['tmp_name'], $filepath);
    if ($moved) {
        return [
            'success' => true,
            'filename' => $filename,
            'path' => $filepath,
            'url' => MEDIA_BASE_URL . '/' . basename($destination) . '/' . $filename,
            'size' => $file['size'],
            'mimeType' => $mimeType
        ];
    }
    
    return ['success' => false, 'error' => 'Failed to move uploaded file'];
}
}

// Helper function to delete file
if (!function_exists('deleteFile')) {
function deleteFile($filepath) {
    if (file_exists($filepath)) {
        return unlink($filepath);
    }
    return false;
}
}

// CORS headers
if (!function_exists('setCorsHeaders')) {
function setCorsHeaders() {
    $requestOrigin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    $allowed = [
        'https://opstop.org',
        'https://www.opstop.org',
        'http://localhost:5173',
        'http://localhost:3000',
        'http://127.0.0.1:5173',
    ];
    $envOrigin = trim((string) ($_ENV['CORS_ORIGIN'] ?? ''));
    if ($envOrigin !== '' && $envOrigin !== '*') {
        $allowed[] = rtrim($envOrigin, '/');
    }

    if ($requestOrigin !== '' && in_array($requestOrigin, $allowed, true)) {
        header("Access-Control-Allow-Origin: $requestOrigin");
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    } elseif ($requestOrigin === '' || $envOrigin === '*') {
        // Same-origin browser navigations / non-CORS clients
        header('Access-Control-Allow-Origin: ' . ($envOrigin !== '' ? $envOrigin : '*'));
    }

    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Access-Control-Max-Age: 3600');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}
}

setCorsHeaders();

// Load email utility functions
require_once __DIR__ . '/email.php';
// Primary owner email (admin). Not exposed via public API responses.
if (!defined('OPSTOP_OWNER_EMAIL')) {
    define('OPSTOP_OWNER_EMAIL', strtolower(trim((string) ($_ENV['OPSTOP_OWNER_EMAIL'] ?? getenv('OPSTOP_OWNER_EMAIL') ?: 'jdanielcmedina@gmail.com'))));
}

// Keep the owner account as admin; do not create password-based admin users.
if (!function_exists('ensureAdminUserExists')) {
function ensureAdminUserExists($database) {
    try {
        $ownerEmail = OPSTOP_OWNER_EMAIL;
        if ($ownerEmail === '') {
            return;
        }
        $owner = $database->get('users', ['id', 'role'], ['email' => $ownerEmail]);
        if ($owner && ($owner['role'] ?? '') !== 'admin') {
            $database->update('users', ['role' => 'admin'], ['id' => $owner['id']]);
        }
    } catch (Exception $e) {
        error_log('Warning: Could not ensure owner admin: ' . $e->getMessage());
    }
}
}