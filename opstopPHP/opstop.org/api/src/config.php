<?php
// Prevent multiple includes
if (defined('OPSTOP_CONFIG_LOADED')) {
    return;
}
define('OPSTOP_CONFIG_LOADED', true);

require_once '/home/opstop/htdocs/opstop.org/api/vendor/autoload.php';

use Dotenv\Dotenv;
use Medoo\Medoo;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

// Load environment variables from config directory
$dotenv = Dotenv::createImmutable('/home/opstop/config/opstop.org/api');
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
if (!defined('JWT_SECRET')) define('JWT_SECRET', $_ENV['JWT_SECRET'] ?? 'your-secret-key-change-this');
if (!defined('JWT_ALGORITHM')) define('JWT_ALGORITHM', 'HS256');
if (!defined('JWT_EXPIRATION')) define('JWT_EXPIRATION', $_ENV['JWT_EXPIRATION'] ?? 86400); // 24 hours

// Media paths (relative to opstop.org root)
// __DIR__ is /home/opstop/config/opstop.org (when loaded from config directory)
// So we need to use absolute path
if (!defined('MEDIA_ROOT')) define('MEDIA_ROOT', '/home/opstop/htdocs/opstop.org/media');
if (!defined('MEDIA_POSTS')) define('MEDIA_POSTS', MEDIA_ROOT . '/posts');
if (!defined('MEDIA_AVATARS')) define('MEDIA_AVATARS', MEDIA_ROOT . '/avatars');
if (!defined('MEDIA_ADS')) define('MEDIA_ADS', MEDIA_ROOT . '/ads');
if (!defined('MEDIA_COMMENTS')) define('MEDIA_COMMENTS', MEDIA_ROOT . '/comments');

// Base URL for media files
if (!defined('MEDIA_BASE_URL')) define('MEDIA_BASE_URL', $_ENV['MEDIA_BASE_URL'] ?? '/media');

// Google OAuth
if (!defined('GOOGLE_CLIENT_ID')) define('GOOGLE_CLIENT_ID', $_ENV['GOOGLE_CLIENT_ID'] ?? '');
if (!defined('GOOGLE_CLIENT_SECRET')) define('GOOGLE_CLIENT_SECRET', $_ENV['GOOGLE_CLIENT_SECRET'] ?? '');

// URLs
if (!defined('FRONTEND_URL')) define('FRONTEND_URL', $_ENV['FRONTEND_URL'] ?? 'https://opstop.org');
if (!defined('BACKEND_URL')) define('BACKEND_URL', $_ENV['BACKEND_URL'] ?? 'https://opstop.org');
if (!defined('API_PREFIX')) define('API_PREFIX', $_ENV['API_PREFIX'] ?? '/api');

// Upload settings
if (!defined('MAX_UPLOAD_SIZE')) define('MAX_UPLOAD_SIZE', $_ENV['MAX_UPLOAD_SIZE'] ?? 50 * 1024 * 1024); // 50MB
if (!defined('ALLOWED_IMAGE_TYPES')) define('ALLOWED_IMAGE_TYPES', ['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
if (!defined('ALLOWED_VIDEO_TYPES')) define('ALLOWED_VIDEO_TYPES', ['video/mp4', 'video/webm', 'video/quicktime']);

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

// Helper function to get current user from request
if (!function_exists('getCurrentUser')) {
function getCurrentUser($database) {
    // Get headers - handle both getallheaders() and $_SERVER
    $headers = [];
    if (function_exists('getallheaders')) {
        $headers = getallheaders();
    } else {
        // Fallback for environments where getallheaders() is not available
        foreach ($_SERVER as $key => $value) {
            if (strpos($key, 'HTTP_') === 0) {
                $headerKey = str_replace(' ', '-', ucwords(str_replace('_', ' ', strtolower(substr($key, 5)))));
                $headers[$headerKey] = $value;
            }
        }
    }
    
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    
    if (empty($authHeader) || !preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
        return null;
    }
    
    $token = $matches[1];
    $payload = verifyToken($token);
    
    if (!$payload) {
        return null;
    }
    
    $user = $database->get('users', '*', ['id' => $payload['userId']]);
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
    if (!isset($file['tmp_name']) || !is_uploaded_file($file['tmp_name'])) {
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
    
    if (move_uploaded_file($file['tmp_name'], $filepath)) {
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
    $origin = $_ENV['CORS_ORIGIN'] ?? '*';
    header("Access-Control-Allow-Origin: $origin");
    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Authorization");
    header("Access-Control-Max-Age: 3600");
    
    if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}
}

// Only set CORS headers if running in web context (not CLI)
if (php_sapi_name() !== 'cli' && isset($_SERVER['REQUEST_METHOD'])) {
    setCorsHeaders();
}
