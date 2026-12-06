<?php
// Email utility — Cloudflare Email Sending Worker first, SMTP fallback.
// Professional transactional templates (Orbitron logo, no blue links).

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
        $htmlBody = opstop_email_layout(
            'Mensagem',
            '<p style="margin:0;white-space:pre-wrap;font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;">'
            . nl2br(htmlspecialchars($textBody, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'))
            . '</p>',
            ''
        );
    }
    if ($textBody === '' && $htmlBody !== '') {
        $textBody = trim(html_entity_decode(strip_tags(str_replace(['<br>', '<br/>', '<br />'], "\n", $htmlBody)), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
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

if (!function_exists('opstop_email_app_url')) {
function opstop_email_app_url(): string {
    return defined('APP_URL') && APP_URL !== '' ? rtrim((string) APP_URL, '/') : 'https://opstop.org';
}
}

if (!function_exists('opstop_email_escape')) {
function opstop_email_escape(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
}

/**
 * Primary CTA — solid brand button, white text, never blue.
 */
if (!function_exists('opstop_email_cta')) {
function opstop_email_cta(string $url, string $label): string {
    $safeUrl = opstop_email_escape($url);
    $safeLabel = opstop_email_escape($label);
    return <<<HTML
<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:28px auto;">
  <tr>
    <td align="center" bgcolor="#E43939" style="border-radius:10px;background-color:#E43939;">
      <!--[if mso]>
      <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="{$safeUrl}" style="height:48px;v-text-anchor:middle;width:240px;" arcsize="12%" stroke="f" fillcolor="#E43939">
        <w:anchorlock/>
        <center style="color:#FFFFFF;font-family:Segoe UI,Arial,sans-serif;font-size:15px;font-weight:700;">{$safeLabel}</center>
      </v:roundrect>
      <![endif]-->
      <!--[if !mso]><!-- -->
      <a href="{$safeUrl}" target="_blank" rel="noopener noreferrer"
         style="display:inline-block;padding:14px 32px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;line-height:1.2;color:#FFFFFF !important;text-decoration:none !important;border-radius:10px;background-color:#E43939;mso-hide:all;">
        {$safeLabel}
      </a>
      <!--<![endif]-->
    </td>
  </tr>
</table>
HTML;
}
}

/**
 * Neutral URL block (not blue) for copy/paste fallbacks.
 */
if (!function_exists('opstop_email_url_block')) {
function opstop_email_url_block(string $url, string $caption = 'Ou copia e cola este endereço no navegador:'): string {
    $safeUrl = opstop_email_escape($url);
    $safeCaption = opstop_email_escape($caption);
    return <<<HTML
<p style="margin:0 0 8px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#6B7280;">{$safeCaption}</p>
<p style="margin:0;padding:14px 16px;background-color:#F4F4F5;border:1px solid #E4E4E7;border-radius:8px;word-break:break-all;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.5;color:#27272A !important;">
  <a href="{$safeUrl}" style="color:#27272A !important;text-decoration:none !important;">{$safeUrl}</a>
</p>
HTML;
}
}

/**
 * Shared professional layout.
 */
if (!function_exists('opstop_email_layout')) {
function opstop_email_layout(string $preheader, string $bodyHtml, string $eyebrow = ''): string {
    $year = date('Y');
    $appUrl = opstop_email_app_url();
    $safePre = opstop_email_escape($preheader);
    $safeEyebrow = $eyebrow !== '' ? opstop_email_escape($eyebrow) : '';
    $eyebrowHtml = $safeEyebrow !== ''
        ? '<p style="margin:0 0 12px;font-family:\'Segoe UI\',Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#A1A1AA;">' . $safeEyebrow . '</p>'
        : '';

    return <<<HTML
<!DOCTYPE html>
<html lang="pt-PT">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>OPSTOP</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@700;800&display=swap" rel="stylesheet">
  <!--[if mso]>
  <style type="text/css">
    body, table, td { font-family: Segoe UI, Arial, sans-serif !important; }
  </style>
  <![endif]-->
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; border-collapse: collapse; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    a { color: #18181B !important; text-decoration: none !important; }
    a:link, a:visited, a:hover, a:active { color: #18181B !important; text-decoration: none !important; }
    .brand-logo { font-family: Orbitron, 'Segoe UI', Arial, sans-serif !important; }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#0B0B0C;width:100% !important;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">
    {$safePre}
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0B0B0C;width:100%;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;width:100%;">
          <tr>
            <td align="center" style="padding:0 0 28px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td bgcolor="#E43939" style="background-color:#E43939;border-radius:8px;padding:8px 12px;">
                    <span class="brand-logo" style="font-family:Orbitron,'Segoe UI',Arial,sans-serif;font-size:14px;font-weight:800;letter-spacing:0.04em;color:#FFFFFF;line-height:1;">OP</span>
                  </td>
                  <td width="12" style="font-size:0;line-height:0;">&nbsp;</td>
                  <td>
                    <span class="brand-logo" style="font-family:Orbitron,'Segoe UI',Arial,sans-serif;font-size:22px;font-weight:800;letter-spacing:0.06em;color:#FFFFFF;line-height:1;">OPSTOP</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td bgcolor="#FFFFFF" style="background-color:#FFFFFF;border-radius:16px;overflow:hidden;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="height:4px;line-height:4px;font-size:0;background:linear-gradient(90deg,#E43939 0%,#991B1B 100%);background-color:#E43939;">&nbsp;</td>
                </tr>
                <tr>
                  <td style="padding:36px 32px 40px;">
                    {$eyebrowHtml}
                    {$bodyHtml}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:28px 12px 8px;">
              <p style="margin:0 0 8px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#A1A1AA;">
                Alertas comunitários de trânsito em Portugal
              </p>
              <p style="margin:0 0 8px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:11px;line-height:1.5;color:#71717A;">
                <a href="{$appUrl}" style="color:#A1A1AA !important;text-decoration:none !important;">opstop.org</a>
                &nbsp;·&nbsp; © {$year} OPSTOP
              </p>
              <p style="margin:0;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:11px;line-height:1.5;color:#52525B;">
                developed by wiot — web &amp; iot
                <a href="https://wiot.pt" style="color:#A1A1AA !important;text-decoration:none !important;">[wiot.pt]</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
}
}

/**
 * Send magic link email
 */
function sendMagicLinkEmail($email, $magicLink) {
    $subject = 'OPSTOP · O teu link de acesso';
    $safeLink = (string) $magicLink;

    $body = <<<HTML
<h1 style="margin:0 0 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:24px;font-weight:700;line-height:1.25;color:#18181B;">
  Entra sem password
</h1>
<p style="margin:0 0 16px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#3F3F46;">
  Recebeste este email porque pediste acesso à OPSTOP. Usa o botão abaixo — é válido durante <strong style="color:#18181B;">15 minutos</strong>.
  Se tiveres a app instalada, o link deve abrir a sessão nela.
</p>
HTML;
    $body .= opstop_email_cta($safeLink, 'Entrar na OPSTOP');
    $body .= '<div style="height:8px;line-height:8px;font-size:0;">&nbsp;</div>';
    $body .= opstop_email_url_block($safeLink);
    $body .= <<<HTML
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 0;">
  <tr>
    <td style="padding:14px 16px;background-color:#FAFAFA;border:1px solid #E4E4E7;border-radius:10px;">
      <p style="margin:0;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.55;color:#52525B;">
        Se este email não estiver na caixa de entrada, verifica a pasta <strong style="color:#27272A;">Spam</strong>,
        Lixo eletrónico ou Promoções e marca o remetente como seguro.
      </p>
    </td>
  </tr>
</table>
<p style="margin:20px 0 0;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#71717A;">
  Se não pediste este acesso, podes ignorar este email com segurança. Nunca partilhamos o teu link.
</p>
HTML;

    $htmlBody = opstop_email_layout(
        'O teu link de acesso à OPSTOP está pronto. Expira em 15 minutos.',
        $body,
        'Autenticação'
    );

    $textBody = "OPSTOP — link de autenticação\n\n"
        . "Abre este link para entrares (sem password):\n"
        . "{$safeLink}\n\n"
        . "Expira em 15 minutos.\n"
        . "Se não pediste isto, ignora o email.\n";

    return sendEmail($email, $subject, $htmlBody, $textBody);
}

/**
 * Ticket first-reply notification (shared template).
 */
function sendTicketReplyEmail(string $toEmail, string $userName, string $ticketSubject, string $replyBody, string $ticketUrl): bool {
    $subject = 'OPSTOP · Resposta ao teu pedido de suporte';
    $safeName = opstop_email_escape($userName !== '' ? $userName : 'utilizador');
    $safeTicketSubject = opstop_email_escape($ticketSubject);
    $safeReply = nl2br(opstop_email_escape(mb_substr($replyBody, 0, 2000)));

    $body = <<<HTML
<h1 style="margin:0 0 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:22px;font-weight:700;line-height:1.3;color:#18181B;">
  Temos uma resposta para ti
</h1>
<p style="margin:0 0 16px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#3F3F46;">
  Olá {$safeName}, a equipa OPSTOP respondeu ao pedido <strong style="color:#18181B;">{$safeTicketSubject}</strong>.
</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 8px;">
  <tr>
    <td style="padding:16px 18px;background-color:#FAFAFA;border-left:3px solid #E43939;border-radius:0 10px 10px 0;">
      <p style="margin:0;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.65;color:#27272A;">{$safeReply}</p>
    </td>
  </tr>
</table>
HTML;
    $body .= opstop_email_cta($ticketUrl, 'Abrir conversa na OPSTOP');
    $body .= '<div style="height:8px;line-height:8px;font-size:0;">&nbsp;</div>';
    $body .= opstop_email_url_block($ticketUrl, 'Se o botão não funcionar, usa este endereço:');
    $body .= <<<HTML
<p style="margin:24px 0 0;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#71717A;">
  Este é o único email automático deste ticket. Continuamos a conversa na app.
</p>
HTML;

    $htmlBody = opstop_email_layout(
        'A OPSTOP respondeu ao teu pedido de suporte.',
        $body,
        'Suporte'
    );

    $textBody = "Olá {$userName},\n\n"
        . "A OPSTOP respondeu ao teu pedido \"{$ticketSubject}\".\n\n"
        . mb_substr($replyBody, 0, 2000) . "\n\n"
        . "Abrir conversa: {$ticketUrl}\n\n"
        . "Este é o único email automático deste ticket.\n";

    return sendEmail($toEmail, $subject, $htmlBody, $textBody);
}

/**
 * Send password reset email (legacy — password auth disabled)
 */
function sendPasswordResetEmail($email, $resetLink) {
    $subject = 'OPSTOP · Acesso sem password';
    $body = <<<HTML
<h1 style="margin:0 0 12px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:22px;font-weight:700;color:#18181B;">
  Password desativada
</h1>
<p style="margin:0;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:#3F3F46;">
  A OPSTOP usa apenas magic link. Pede um novo link de acesso na app em
  <span style="color:#18181B !important;">opstop.org</span>.
</p>
HTML;
    $htmlBody = opstop_email_layout('A OPSTOP já não usa passwords.', $body, 'Conta');
    $textBody = "A OPSTOP usa apenas magic link. Pede um novo link de acesso em opstop.org.";
    return sendEmail($email, $subject, $htmlBody, $textBody);
}
