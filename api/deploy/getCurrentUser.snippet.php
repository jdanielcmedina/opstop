// Helper function to get current user from request (Bearer + HttpOnly cookie keep-alive)
if (!function_exists('getCurrentUser')) {
function getCurrentUser($database) {
    $headers = [];
    if (function_exists('getallheaders')) {
        $headers = getallheaders() ?: [];
    } else {
        foreach ($_SERVER as $key => $value) {
            if (strpos($key, 'HTTP_') === 0) {
                $headerKey = str_replace(' ', '-', ucwords(str_replace('_', ' ', strtolower(substr($key, 5)))));
                $headers[$headerKey] = $value;
            }
        }
    }

    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    $token = '';
    if (!empty($authHeader) && preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
        $token = trim((string) $matches[1]);
    }
    if ($token === '') {
        $token = trim((string) ($_COOKIE['opstop_session'] ?? ''));
    }
    if ($token === '' && !empty($_SERVER['HTTP_COOKIE'])) {
        foreach (explode(';', (string) $_SERVER['HTTP_COOKIE']) as $part) {
            $part = trim($part);
            if (stripos($part, 'opstop_session=') === 0) {
                $token = trim(substr($part, strlen('opstop_session=')));
                break;
            }
        }
    }
    if ($token === '') {
        return null;
    }

    $payload = verifyToken($token);
    if (!$payload || empty($payload['userId'])) {
        return null;
    }
    if (($payload['typ'] ?? '') === 'magic') {
        return null;
    }

    $user = $database->get('users', '*', ['id' => $payload['userId']]);
    return $user ?: null;
}
}
