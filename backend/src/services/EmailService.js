import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create reusable transporter
const createTransporter = () => {
  // Support both EMAIL_* and SMTP_* environment variables
  const smtpHost = process.env.SMTP_HOST || process.env.EMAIL_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT) || 587;
  const smtpSecure = process.env.SMTP_SECURE === 'true' || process.env.EMAIL_SECURE === 'true';
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const smtpPassword = process.env.SMTP_PASSWORD || process.env.EMAIL_PASS;
  const emailFrom = process.env.EMAIL_FROM || smtpUser;
  const emailFromName = process.env.EMAIL_FROM_NAME || 'OpStop';

  // Use SMTP configuration from environment variables
  const smtpConfig = {
    host: smtpHost || 'smtp.gmail.com',
    port: smtpPort,
    secure: smtpSecure, // true for 465, false for other ports
    auth: {
      user: smtpUser,
      pass: smtpPassword
    }
  };

  // If no SMTP config, use ethereal.email for testing (development only)
  if (!smtpUser || !smtpPassword) {
    console.warn('⚠️  SMTP not configured. Emails will not be sent. Set SMTP_USER/SMTP_PASSWORD or EMAIL_USER/EMAIL_PASS in .env');
    return null;
  }

  // Store email from info for later use
  global.emailFrom = emailFrom;
  global.emailFromName = emailFromName;

  return nodemailer.createTransport(smtpConfig);
};

const transporter = createTransporter();

// Get frontend URL
const getFrontendUrl = () => {
  return process.env.FRONTEND_URL || 'http://localhost:5173';
};

/**
 * Send password reset email
 */
export const sendPasswordResetEmail = async (email, resetToken) => {
  if (!transporter) {
    console.error('Cannot send email: SMTP not configured');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const resetUrl = `${getFrontendUrl()}/reset-password?token=${resetToken}`;

    const fromEmail = global.emailFrom || process.env.SMTP_USER || process.env.EMAIL_USER;
    const fromName = global.emailFromName || 'OpStop';

    const mailOptions = {
      from: `"${fromName}" <${fromEmail}>`,
      to: email,
      subject: 'Recuperação de Password - OpStop',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Recuperação de Password</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #00E676 0%, #00C853 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 800;">OPSTOP</h1>
          </div>
          <div style="background: #ffffff; padding: 40px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333; margin-top: 0; font-size: 24px;">Recuperação de Password</h2>
            <p style="color: #666; font-size: 16px;">Recebeste este email porque solicitaste a recuperação da tua password na OpStop.</p>
            <p style="color: #666; font-size: 16px;">Clica no botão abaixo para redefinir a tua password:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" style="display: inline-block; background: #00E676; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">Redefinir Password</a>
            </div>
            <p style="color: #999; font-size: 14px; margin-top: 30px;">Ou copia e cola este link no teu browser:</p>
            <p style="color: #666; font-size: 12px; word-break: break-all; background: #f5f5f5; padding: 10px; border-radius: 4px;">${resetUrl}</p>
            <p style="color: #999; font-size: 14px; margin-top: 30px;">Este link expira em 1 hora.</p>
            <p style="color: #999; font-size: 14px;">Se não solicitaste esta recuperação, podes ignorar este email.</p>
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">© ${new Date().getFullYear()} OpStop. Todos os direitos reservados.</p>
          </div>
        </body>
        </html>
      `,
      text: `
        Recuperação de Password - OpStop
        
        Recebeste este email porque solicitaste a recuperação da tua password na OpStop.
        
        Clica no link abaixo para redefinir a tua password:
        ${resetUrl}
        
        Este link expira em 1 hora.
        
        Se não solicitaste esta recuperação, podes ignorar este email.
        
        © ${new Date().getFullYear()} OpStop. Todos os direitos reservados.
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Password reset email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send welcome email (optional)
 */
export const sendWelcomeEmail = async (email, username) => {
  if (!transporter) {
    console.log('SMTP not configured, skipping welcome email');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const fromEmail = global.emailFrom || process.env.SMTP_USER || process.env.EMAIL_USER;
    const fromName = global.emailFromName || 'OpStop';

    const mailOptions = {
      from: `"${fromName}" <${fromEmail}>`,
      to: email,
      subject: 'Bem-vindo ao OpStop!',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Bem-vindo ao OpStop</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #00E676 0%, #00C853 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 800;">OPSTOP</h1>
          </div>
          <div style="background: #ffffff; padding: 40px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333; margin-top: 0; font-size: 24px;">Bem-vindo, ${username || 'Utilizador'}!</h2>
            <p style="color: #666; font-size: 16px;">A tua conta foi criada com sucesso. Estás pronto para começar a usar o OpStop!</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${getFrontendUrl()}" style="display: inline-block; background: #00E676; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">Começar</a>
            </div>
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">© ${new Date().getFullYear()} OpStop. Todos os direitos reservados.</p>
          </div>
        </body>
        </html>
      `,
      text: `
        Bem-vindo ao OpStop!
        
        Olá ${username || 'Utilizador'},
        
        A tua conta foi criada com sucesso. Estás pronto para começar a usar o OpStop!
        
        Visita: ${getFrontendUrl()}
        
        © ${new Date().getFullYear()} OpStop. Todos os direitos reservados.
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send magic link email
 */
export const sendMagicLinkEmail = async (email, magicToken) => {
  if (!transporter) {
    console.error('Cannot send email: SMTP not configured');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const magicUrl = `${getFrontendUrl()}/auth/callback?token=${magicToken}`;

    const fromEmail = global.emailFrom || process.env.SMTP_USER || process.env.EMAIL_USER;
    const fromName = global.emailFromName || 'OpStop';

    const mailOptions = {
      from: `"${fromName}" <${fromEmail}>`,
      to: email,
      subject: 'Link de acesso - OpStop',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Link de Acesso</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #00E676 0%, #00C853 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 800;">OPSTOP</h1>
          </div>
          <div style="background: #ffffff; padding: 40px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333; margin-top: 0; font-size: 24px;">Link de Acesso</h2>
            <p style="color: #666; font-size: 16px;">Recebeste este email porque solicitaste um link de acesso para entrar na OpStop.</p>
            <p style="color: #666; font-size: 16px;">Clica no botão abaixo para entrar na tua conta:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${magicUrl}" style="display: inline-block; background: #00E676; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">Entrar na OpStop</a>
            </div>
            <p style="color: #999; font-size: 14px; margin-top: 30px;">Ou copia e cola este link no teu browser:</p>
            <p style="color: #666; font-size: 12px; word-break: break-all; background: #f5f5f5; padding: 10px; border-radius: 4px;">${magicUrl}</p>
            <p style="color: #999; font-size: 14px; margin-top: 30px;">Este link expira em 15 minutos.</p>
            <p style="color: #999; font-size: 14px;">Se não solicitaste este link, podes ignorar este email.</p>
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">© ${new Date().getFullYear()} OpStop. Todos os direitos reservados.</p>
          </div>
        </body>
        </html>
      `,
      text: `
        Link de Acesso - OpStop
        
        Recebeste este email porque solicitaste um link de acesso para entrar na OpStop.
        
        Clica no link abaixo para entrar na tua conta:
        ${magicUrl}
        
        Este link expira em 15 minutos.
        
        Se não solicitaste este link, podes ignorar este email.
        
        © ${new Date().getFullYear()} OpStop. Todos os direitos reservados.
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Magic link email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending magic link email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send password change confirmation email
 */
export const sendPasswordChangeConfirmationEmail = async (email, confirmToken) => {
  if (!transporter) {
    console.error('Cannot send email: SMTP not configured');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const confirmUrl = `${getFrontendUrl()}/settings/confirm-password?token=${confirmToken}`;

    const fromEmail = global.emailFrom || process.env.SMTP_USER || process.env.EMAIL_USER;
    const fromName = global.emailFromName || 'OpStop';

    const mailOptions = {
      from: `"${fromName}" <${fromEmail}>`,
      to: email,
      subject: 'Confirmar Alteração de Password - OpStop',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Confirmar Alteração de Password</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #00E676 0%, #00C853 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 800;">OPSTOP</h1>
          </div>
          <div style="background: #ffffff; padding: 40px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333; margin-top: 0; font-size: 24px;">Confirmar Alteração de Password</h2>
            <p style="color: #666; font-size: 16px;">Recebeste este email porque solicitaste a alteração da tua password na OpStop.</p>
            <p style="color: #666; font-size: 16px;">Clica no botão abaixo para confirmar a alteração:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${confirmUrl}" style="display: inline-block; background: #00E676; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">Confirmar Alteração</a>
            </div>
            <p style="color: #999; font-size: 14px; margin-top: 30px;">Ou copia e cola este link no teu browser:</p>
            <p style="color: #666; font-size: 12px; word-break: break-all; background: #f5f5f5; padding: 10px; border-radius: 4px;">${confirmUrl}</p>
            <p style="color: #999; font-size: 14px; margin-top: 30px;">Este link expira em 1 hora.</p>
            <p style="color: #999; font-size: 14px;">Se não solicitaste esta alteração, podes ignorar este email. A tua password permanecerá inalterada.</p>
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">© ${new Date().getFullYear()} OpStop. Todos os direitos reservados.</p>
          </div>
        </body>
        </html>
      `,
      text: `
        Confirmar Alteração de Password - OpStop
        
        Recebeste este email porque solicitaste a alteração da tua password na OpStop.
        
        Clica no link abaixo para confirmar a alteração:
        ${confirmUrl}
        
        Este link expira em 1 hora.
        
        Se não solicitaste esta alteração, podes ignorar este email. A tua password permanecerá inalterada.
        
        © ${new Date().getFullYear()} OpStop. Todos os direitos reservados.
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Password change confirmation email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending password change confirmation email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send email change notification to current email
 */
export const sendEmailChangeNotificationEmail = async (currentEmail, newEmail) => {
  if (!transporter) {
    console.error('Cannot send email: SMTP not configured');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const fromEmail = global.emailFrom || process.env.SMTP_USER || process.env.EMAIL_USER;
    const fromName = global.emailFromName || 'OpStop';

    const mailOptions = {
      from: `"${fromName}" <${fromEmail}>`,
      to: currentEmail,
      subject: 'Alteração de Email Solicitada - OpStop',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Alteração de Email Solicitada</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #00E676 0%, #00C853 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 800;">OPSTOP</h1>
          </div>
          <div style="background: #ffffff; padding: 40px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333; margin-top: 0; font-size: 24px;">Alteração de Email Solicitada</h2>
            <p style="color: #666; font-size: 16px;">Recebeste este email porque foi solicitada uma alteração do email da tua conta OpStop.</p>
            <div style="background: #f5f5f5; padding: 20px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #666; font-size: 14px; margin: 0 0 10px 0;"><strong>Email atual:</strong> ${currentEmail}</p>
              <p style="color: #666; font-size: 14px; margin: 0;"><strong>Novo email:</strong> ${newEmail}</p>
            </div>
            <p style="color: #666; font-size: 16px;">Foi enviado um email de confirmação para <strong>${newEmail}</strong>. A alteração só será efetuada após confirmação através desse email.</p>
            <p style="color: #999; font-size: 14px; margin-top: 30px;">Se não solicitaste esta alteração, podes ignorar este email. O email da conta permanecerá inalterado se não for confirmado.</p>
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">© ${new Date().getFullYear()} OpStop. Todos os direitos reservados.</p>
          </div>
        </body>
        </html>
      `,
      text: `
        Alteração de Email Solicitada - OpStop
        
        Recebeste este email porque foi solicitada uma alteração do email da tua conta OpStop.
        
        Email atual: ${currentEmail}
        Novo email: ${newEmail}
        
        Foi enviado um email de confirmação para ${newEmail}. A alteração só será efetuada após confirmação através desse email.
        
        Se não solicitaste esta alteração, podes ignorar este email. O email da conta permanecerá inalterado se não for confirmado.
        
        © ${new Date().getFullYear()} OpStop. Todos os direitos reservados.
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email change notification email sent to current email:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email change notification email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Send email change confirmation email to new email
 */
export const sendEmailChangeConfirmationEmail = async (currentEmail, newEmail, confirmToken) => {
  if (!transporter) {
    console.error('Cannot send email: SMTP not configured');
    return { success: false, error: 'Email service not configured' };
  }

  try {
    const confirmUrl = `${getFrontendUrl()}/settings/confirm-email?token=${confirmToken}`;

    const fromEmail = global.emailFrom || process.env.SMTP_USER || process.env.EMAIL_USER;
    const fromName = global.emailFromName || 'OpStop';

    // Send to new email
    const mailOptions = {
      from: `"${fromName}" <${fromEmail}>`,
      to: newEmail,
      subject: 'Associar Email à Conta OpStop',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Associar Email à Conta</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #00E676 0%, #00C853 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 800;">OPSTOP</h1>
          </div>
          <div style="background: #ffffff; padding: 40px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
            <h2 style="color: #333; margin-top: 0; font-size: 24px;">Associar Email à Conta OpStop</h2>
            <p style="color: #666; font-size: 16px;">Recebeste este email porque alguém solicitou associar o email <strong>${newEmail}</strong> à conta OpStop que tem atualmente o email <strong>${currentEmail}</strong>.</p>
            <p style="color: #666; font-size: 16px;">Clica no botão abaixo para confirmar e associar este email à conta:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${confirmUrl}" style="display: inline-block; background: #00E676; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">Confirmar e Associar</a>
            </div>
            <p style="color: #999; font-size: 14px; margin-top: 30px;">Ou copia e cola este link no teu browser:</p>
            <p style="color: #666; font-size: 12px; word-break: break-all; background: #f5f5f5; padding: 10px; border-radius: 4px;">${confirmUrl}</p>
            <p style="color: #999; font-size: 14px; margin-top: 30px;">Este link expira em 24 horas.</p>
            <p style="color: #999; font-size: 14px;">Se não solicitaste associar este email à conta OpStop, podes ignorar este email. O email não será associado se não confirmares.</p>
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">© ${new Date().getFullYear()} OpStop. Todos os direitos reservados.</p>
          </div>
        </body>
        </html>
      `,
      text: `
        Associar Email à Conta OpStop
        
        Recebeste este email porque alguém solicitou associar o email ${newEmail} à conta OpStop que tem atualmente o email ${currentEmail}.
        
        Clica no link abaixo para confirmar e associar este email à conta:
        ${confirmUrl}
        
        Este link expira em 24 horas.
        
        Se não solicitaste associar este email à conta OpStop, podes ignorar este email. O email não será associado se não confirmares.
        
        © ${new Date().getFullYear()} OpStop. Todos os direitos reservados.
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email change confirmation email sent to new email:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email change confirmation email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Test email configuration
 */
export const testEmailConfig = async () => {
  if (!transporter) {
    return { success: false, error: 'SMTP not configured' };
  }

  try {
    await transporter.verify();
    return { success: true, message: 'SMTP configuration is valid' };
  } catch (error) {
    return { success: false, error: error.message };
  }
};
