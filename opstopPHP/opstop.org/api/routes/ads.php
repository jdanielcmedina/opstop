<?php
// Ads routes

// Get ads
if ($path === '/ads' && $method === 'GET') {
    $routeHandled = true;
    
    try {
        // Always return empty array for now (table may not exist yet)
        jsonResponse(['success' => true, 'ads' => []]);
    } catch (Exception $e) {
        jsonResponse(['success' => true, 'ads' => []]);
    } catch (Throwable $e) {
        jsonResponse(['success' => true, 'ads' => []]);
    }
}
