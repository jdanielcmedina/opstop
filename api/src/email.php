<?php
// Email utility — Cloudflare Email Sending Worker first, SMTP fallback.

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

/**
 * Send email via Cloudflare Worker gateway (preferred) or SMTP.
 */
function sendEmail($to, $subject, $htmlBody, $textBody = '') {
    $to = strtolower(trim((string) $to));
    $subject = trim((string) $subject);
    $htmlBody = trim((string) $htmlBody);
    $textBody = trim((string) $textBody);

    if ($to === '' || !str_contains($to, '@') || $subject === '' || ($htmlBody === '' && $textBody === '')) {
        error_log('[EMAIL_ERROR] invalid_input');
        return false;
    }

    if ($htmlBody === '' && $textBody !== '') {
        $htmlBody = '<pre style="font-family:sans-serif;white-space:pre-wrap">' .
            htmlspecialchars($textBody, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') .
            '</pre>';
    }
    if ($textBody === '' && $htmlBody !== '') {
        $textBody = trim(strip_tags($htmlBody));
    }

    if (sendEmailViaCloudflareWorker($to, $subject, $htmlBody, $textBody)) {
        return true;
    }

    return sendEmailViaSmtp($to, $subject, $htmlBody, $textBody);
}

function sendEmailViaCloudflareWorker($to, $subject, $htmlBody, $textBody) {
    $base = defined('CF_EMAIL_WORKER_URL') ? rtrim((string) CF_EMAIL_WORKER_URL, '/') : '';
    $secret = defined('CF_EMAIL_WORKER_SECRET') ? (string) CF_EMAIL_WORKER_SECRET : '';
    if ($base === '' || $secret === '') {
        return false;
    }

    $from = defined('SMTP_FROM') && SMTP_FROM !== '' ? SMTP_FROM : 'noreply@opstop.org';
    $fromName = defined('SMTP_FROM_NAME') && SMTP_FROM_NAME !== '' ? SMTP_FROM_NAME : 'OPSTOP';

    $payload = json_encode([
        'to' => $to,
        'subject' => $subject,
        'html' => $htmlBody,
        'text' => $textBody,
        'from' => $from,
        'fromName' => $fromName,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    $ch = curl_init($base . '/send');
    if ($ch === false) {
        error_log('[EMAIL_ERROR] curl_init failed for CF worker');
        return false;
    }

    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $secret,
            'Accept: application/json',
        ],
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 20,
    ]);

    $raw = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $cerr = curl_error($ch);
    unset($ch);

    if ($raw === false) {
        error_log('[EMAIL_ERROR] CF worker curl: ' . $cerr);
        return false;
    }

    $data = json_decode($raw, true);
    if ($code >= 200 && $code < 300 && is_array($data) && !empty($data['ok'])) {
        $mid = isset($data['messageId']) ? (string) $data['messageId'] : '';
        error_log('[EMAIL_SENT] via=cf-worker to=' . $to . ' messageId=' . $mid);
        return true;
    }

    $err = is_array($data) ? (string) ($data['error'] ?? ('http_' . $code)) : ('http_' . $code);
    error_log('[EMAIL_ERROR] CF worker failed: ' . $err);
    return false;
}

function sendEmailViaSmtp($to, $subject, $htmlBody, $textBody) {
    if (empty(SMTP_HOST) || empty(SMTP_USER)) {
        error_log('[EMAIL_ERROR] SMTP not configured and CF worker unavailable');
        return false;
    }

    try {
        $mail = new PHPMailer(true);
        $mail->CharSet = PHPMailer::CHARSET_UTF8;
        $mail->isSMTP();
        $mail->Host = SMTP_HOST;
        $mail->SMTPAuth = true;
        $mail->Username = SMTP_USER;
        $mail->Password = SMTP_PASSWORD;
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = SMTP_PORT;
        $mail->SMTPOptions = [
            'ssl' => [
                'verify_peer' => false,
                'verify_peer_name' => false,
                'allow_self_signed' => true,
            ],
        ];
        $mail->setFrom(SMTP_FROM, SMTP_FROM_NAME);
        $mail->addAddress($to);
        $mail->isHTML(true);
        $mail->Subject = $subject;
        $mail->Body = $htmlBody;
        if ($textBody !== '') {
            $mail->AltBody = $textBody;
        }
        $mail->send();
        error_log('[EMAIL_SENT] via=smtp to=' . $to);
        return true;
    } catch (Exception $e) {
        error_log('[EMAIL_ERROR] SMTP failed: ' . ($mail->ErrorInfo ?? $e->getMessage()));
        return false;
    }
}

/**
 * Send magic link email
 */
function sendMagicLinkEmail($email, $magicLink) {
    $subject = 'OPSTOP - Link de autenticação';

    $htmlBody = <<<HTML
<!DOCTYPE html>
<html lang="pt-PT">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #e43939; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 20px; border: 1px solid #ddd; border-radius: 0 0 5px 5px; }
        .button { display: inline-block; background-color: #e43939; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { font-size: 12px; color: #999; margin-top: 20px; text-align: center; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>OPSTOP</h1>
        </div>
        <div class="content">
            <h2>Entra sem password</h2>
            <p>Olá,</p>
            <p>Clica no botão abaixo para entrares na OPSTOP. Não precisas de password.</p>
            <a href="{$magicLink}" class="button">Entrar na OPSTOP</a>
            <p>Ou copia e cola este link no navegador:</p>
            <p style="word-break: break-all; background-color: #f0f0f0; padding: 10px; border-radius: 3px;">{$magicLink}</p>
            <p>Este link expira em 15 minutos.</p>
            <p>Se não pediste este email, podes ignorá-lo.</p>
        </div>
        <div class="footer">
            <p>&copy; 2026 OPSTOP. Todos os direitos reservados.</p>
        </div>
    </div>
</body>
</html>
HTML;

    $textBody = "OPSTOP — link de autenticação\n\n" .
        "Abre este link para entrares (sem password):\n" .
        "{$magicLink}\n\n" .
        "Expira em 15 minutos. Se não pediste isto, ignora o email.";

    return sendEmail($email, $subject, $htmlBody, $textBody);
}

/**
 * Send password reset email (legacy — password auth disabled)
 */
function sendPasswordResetEmail($email, $resetLink) {
    $subject = 'OPSTOP - Redefinir Password';
    $htmlBody = '<p>A OPSTOP usa apenas magic link. Pede um novo link de acesso na app.</p>';
    $textBody = 'A OPSTOP usa apenas magic link. Pede um novo link de acesso na app.';
    return sendEmail($email, $subject, $htmlBody, $textBody);
}
