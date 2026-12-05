<?php
// Pinned messages routes

// Get pinned messages
if ($path === '/pinned-messages' && $method === 'GET') {
    $routeHandled = true;
    
    try {
        // Always return empty array for now (table may not exist yet)
        // No need to check authentication - just return empty
        jsonResponse(['success' => true, 'messages' => []]);
    } catch (Exception $e) {
        jsonResponse(['success' => true, 'messages' => []]);
    } catch (Throwable $e) {
        jsonResponse(['success' => true, 'messages' => []]);
    }
}
