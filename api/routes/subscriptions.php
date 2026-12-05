<?php
// Subscription plans (free / plus / premium)

$OPSTOP_PLANS = [
    'free' => [
        'id' => 'free',
        'name' => 'Free',
        'price_cents' => 0,
        'features' => ['feed', 'map_basic', 'post', 'messages_limited', 'ads'],
    ],
    'plus' => [
        'id' => 'plus',
        'name' => 'Plus',
        'price_cents' => 299,
        'features' => ['feed', 'map_advanced', 'post', 'messages', 'history_extended', 'fewer_ads', 'badge_plus'],
    ],
    'premium' => [
        'id' => 'premium',
        'name' => 'Premium',
        'price_cents' => 599,
        'features' => ['feed', 'map_advanced', 'post', 'messages_priority', 'history_extended', 'no_ads', 'stats', 'badge_premium', 'priority_support'],
    ],
];

if ($path === '/subscriptions/plans' && $method === 'GET') {
    $routeHandled = true;
    jsonResponse([
        'success' => true,
        'plans' => array_values($OPSTOP_PLANS),
        'premiumFeatures' => [
            'map_advanced' => 'Filtros e camadas avançadas no mapa',
            'no_ads' => 'Sem anúncios',
            'stats' => 'Estatísticas e focos regionais',
            'messages_priority' => 'Mensagens prioritárias',
            'badge_premium' => 'Distintivo Premium no perfil',
            'history_extended' => 'Histórico alargado de alertas',
        ],
    ]);
}

if ($path === '/subscriptions/me' && $method === 'GET') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => ['message' => 'Unauthorized', 'code' => 'UNAUTHORIZED']], 401);
    }
    $status = $user['subscription_status'] ?? 'free';
    jsonResponse([
        'success' => true,
        'subscription' => [
            'status' => $status,
            'expiry' => $user['subscription_expiry'] ?? null,
            'payment_status' => $user['subscription_payment_status'] ?? 'none',
            'notes' => $user['subscription_notes'] ?? null,
            'plan' => $OPSTOP_PLANS[$status] ?? $OPSTOP_PLANS['free'],
            'isPremium' => in_array($status, ['plus', 'premium'], true),
        ],
    ]);
}

if ($path === '/subscriptions/select' && $method === 'POST') {
    $routeHandled = true;
    $user = getCurrentUser($database);
    if (!$user) {
        jsonResponse(['error' => ['message' => 'Unauthorized', 'code' => 'UNAUTHORIZED']], 401);
    }

    $plan = strtolower(trim((string) ($body['plan'] ?? '')));
    if (!isset($OPSTOP_PLANS[$plan])) {
        jsonResponse(['error' => ['message' => 'Plano inválido.', 'code' => 'VALIDATION_ERROR']], 400);
    }

    $paymentStatus = 'none';
    $expiry = null;
    $notes = null;

    if ($plan === 'free') {
        $paymentStatus = 'none';
        $notes = 'Downgrade to free at ' . date('c');
    } else {
        // Manual / pending payment until a gateway is wired
        $paymentStatus = 'pending';
        $expiry = (new DateTimeImmutable('+30 days'))->format('Y-m-d H:i:s.v');
        $notes = 'Plan selected; awaiting payment confirmation';
        // Activate immediately for UX in this phase; payment_status stays pending for ops
    }

    $database->update('users', [
        'subscription_status' => $plan,
        'subscription_expiry' => $expiry,
        'subscription_payment_status' => $paymentStatus,
        'subscription_notes' => $notes,
    ], ['id' => $user['id']]);

    $fresh = $database->get('users', ['id', 'email', 'username', 'subscription_status', 'subscription_expiry', 'subscription_payment_status'], ['id' => $user['id']]);

    jsonResponse([
        'success' => true,
        'subscription' => [
            'status' => $fresh['subscription_status'],
            'expiry' => $fresh['subscription_expiry'],
            'payment_status' => $fresh['subscription_payment_status'],
            'plan' => $OPSTOP_PLANS[$plan],
        ],
        'user' => $fresh,
    ]);
}
