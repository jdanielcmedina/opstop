<?php
require_once __DIR__ . '/../vendor/autoload.php';

use Dotenv\Dotenv;
use Medoo\Medoo;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

// Load environment variables
$dotenv = Dotenv::createImmutable(__DIR__ . '/..');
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
define('JWT_SECRET', $_ENV['JWT_SECRET'] ?? 'kglckadghjdae3d78632igudsiqudtid7c6wd');
define('JWT_ALGORITHM', 'HS256');
define('JWT_EXPIRATION', $_ENV['JWT_EXPIRATION'] ?? 86400); // 24 hours

// Helper function to generate JWT token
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

// Helper function to verify JWT token
function verifyToken($token) {
    try {
        $decoded = JWT::decode($token, new Key(JWT_SECRET, JWT_ALGORITHM));
        return (array) $decoded;
    } catch (Exception $e) {
        return null;
    }
}

// Helper function to get current user from request
function getCurrentUser($database) {
    $headers = getallheaders();
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    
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

// Helper function to send JSON response
function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// Helper function to generate UUID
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

// CORS headers
function setCorsHeaders() {
    $origin = $_ENV['CORS_ORIGIN'] ?? '*';
    header("Access-Control-Allow-Origin: $origin");
    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Authorization");
    header("Access-Control-Max-Age: 3600");
    
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}

setCorsHeaders();
