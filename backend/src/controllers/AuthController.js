import pool from '../config/database.js';
import bcrypt from 'bcryptjs';
import { generateToken, generatePasswordResetToken, verifyPasswordResetToken, generateMagicLinkToken, verifyMagicLinkToken } from '../utils/jwt.js';
import { sendPasswordResetEmail, sendWelcomeEmail, sendMagicLinkEmail } from '../services/EmailService.js';

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email e password são obrigatórios' }
      });
    }

    // Find user by email
    const [users] = await pool.query(`
      SELECT id, email, username, password, avatar, isauthorityagent, createdat
      FROM users 
      WHERE email = ?
    `, [email]);

    if (users.length === 0) {
      console.log(`Login attempt failed: User not found for email: ${email}`);
      return res.status(401).json({
        success: false,
        error: { 
          message: 'Email ou password incorretos',
          code: 'INVALID_CREDENTIALS'
        }
      });
    }

    const user = users[0];

    // Check if user has a password (some users might not have one if created via OAuth)
    if (!user.password) {
      console.log(`Login attempt failed: User ${user.id} (${email}) has no password (OAuth user)`);
      return res.status(401).json({
        success: false,
        error: { 
          message: 'Esta conta foi criada com Google. Por favor, usa o botão "Continuar com Google" para entrar.',
          code: 'GOOGLE_ACCOUNT_ONLY'
        }
      });
    }

    // Verify password - trim password to handle any whitespace issues
    const trimmedPassword = password?.trim() || password;
    const isValidPassword = await bcrypt.compare(trimmedPassword, user.password);

    if (!isValidPassword) {
      console.log(`Login attempt failed: Invalid password for user ${user.id} (${email})`);
      return res.status(401).json({
        success: false,
        error: { 
          message: 'Email ou password incorretos',
          code: 'INVALID_CREDENTIALS'
        }
      });
    }
    
    console.log(`Login successful for user ${user.id} (${email})`);

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      username: user.username
    });

    // Return user data (without password)
    res.json({
      success: true,
      token,
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          avatarUrl: user.avatar,
          isAuthorityAgent: Boolean(user.isauthorityagent),
          createdAt: user.createdat
        }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Erro ao fazer login' }
    });
  }
};

export const register = async (req, res) => {
  try {
    const { email, password, username } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email e password são obrigatórios' }
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: { message: 'A password deve ter pelo menos 8 caracteres' }
      });
    }

    // Check if user already exists
    const [existingUsers] = await pool.query(`
      SELECT id FROM users WHERE email = ?
    `, [email]);

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        error: { message: 'Já existe uma conta com este email' }
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate username if not provided
    const finalUsername = username || email.split('@')[0];

    // Create user
    const [result] = await pool.query(`
      INSERT INTO users (email, username, password, createdat, updatedat)
      VALUES (?, ?, ?, NOW(), NOW())
    `, [email, finalUsername, hashedPassword]);

    // Get the created user
    const [users] = await pool.query(`
      SELECT id, email, username, avatar, isauthorityagent, createdat
      FROM users 
      WHERE email = ?
    `, [email]);

    const newUser = users[0];

    // Generate JWT token
    const token = generateToken({
      userId: newUser.id,
      email: newUser.email,
      username: newUser.username
    });

    // Send welcome email (non-blocking)
    sendWelcomeEmail(newUser.email, newUser.username).catch(err => {
      console.error('Failed to send welcome email:', err);
      // Don't fail registration if email fails
    });

    res.status(201).json({
      success: true,
      token,
          user: {
            id: newUser.id,
            email: newUser.email,
            username: newUser.username,
            avatarUrl: newUser.avatar,
            isAuthorityAgent: Boolean(newUser.isauthorityagent),
            createdAt: newUser.createdat
          }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Erro ao criar conta' }
    });
  }
};

export const checkAuth = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.json({
        success: true,
        authenticated: false
      });
    }

    const token = authHeader.substring(7);
    const jwt = (await import('jsonwebtoken')).default;
    const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
    
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const userId = decoded.userId || decoded.id;

      // Get user from database
      const [users] = await pool.query(`
        SELECT id, email, username, avatar, isauthorityagent, createdat, updatedat, googleid
        FROM users
        WHERE id = ?
      `, [userId]);

      if (users.length === 0) {
        return res.json({
          success: true,
          authenticated: false
        });
      }

      const user = users[0];

      res.json({
        success: true,
        authenticated: true,
            user: {
              id: user.id,
              email: user.email,
              username: user.username,
              avatarUrl: user.avatar,
              isAuthorityAgent: Boolean(user.isauthorityagent),
              createdAt: user.createdat,
              updatedAt: user.updatedat,
              hasGoogleAccount: Boolean(user.googleid)
            }
      });
    } catch (tokenError) {
      return res.json({
        success: true,
        authenticated: false
      });
    }
  } catch (error) {
    console.error('Auth check error:', error);
    res.json({
      success: true,
      authenticated: false
    });
  }
};

export const requestPasswordReset = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email é obrigatório' }
      });
    }

    // Find user
    const [users] = await pool.query(`
      SELECT id, email FROM users WHERE email = ?
    `, [email]);

    // Don't reveal if user exists or not (security best practice)
    // Always return success message
    if (users.length === 0) {
      return res.json({
        success: true,
        message: 'Se o email existir, receberás um link de recuperação'
      });
    }

    const user = users[0];

    // Check if user has a password (Google-only accounts can't reset password)
    if (!user.password) {
      // Still return success to not reveal account type
      return res.json({
        success: true,
        message: 'Se o email existir, receberás um link de recuperação'
      });
    }

    // Generate reset token
    const resetToken = generatePasswordResetToken(user.id, user.email);

    // Send email
    const emailResult = await sendPasswordResetEmail(user.email, resetToken);

    if (!emailResult.success) {
      console.error('Failed to send password reset email:', emailResult.error);
      // Still return success to not reveal if email failed
      return res.json({
        success: true,
        message: 'Se o email existir, receberás um link de recuperação'
      });
    }

    res.json({
      success: true,
      message: 'Se o email existir, receberás um link de recuperação'
    });
  } catch (error) {
    console.error('Password reset request error:', error);
    // Always return success to not reveal errors
    res.json({
      success: true,
      message: 'Se o email existir, receberás um link de recuperação'
    });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        error: { message: 'Token e password são obrigatórios' }
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: { message: 'A password deve ter pelo menos 8 caracteres' }
      });
    }

    // Verify reset token
    let decoded;
    try {
      decoded = verifyPasswordResetToken(token);
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: { message: 'Token inválido ou expirado. Solicita um novo link de recuperação.' }
      });
    }

    const { userId, email } = decoded;

    // Verify user exists
    const [users] = await pool.query(`
      SELECT id, email, password FROM users WHERE id = ? AND email = ?
    `, [userId, email]);

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Utilizador não encontrado' }
      });
    }

    const user = users[0];

    // Check if user has a password (Google-only accounts)
    if (!user.password) {
      return res.status(400).json({
        success: false,
        error: { message: 'Esta conta foi criada com Google. Não é possível definir uma password.' }
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update password
    await pool.query(`
      UPDATE users 
      SET password = ?, updatedat = NOW()
      WHERE id = ?
    `, [hashedPassword, userId]);

    console.log(`Password reset successful for user ${userId} (${email})`);

    res.json({
      success: true,
      message: 'Password redefinida com sucesso. Podes fazer login com a nova password.'
    });
  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Erro ao redefinir password' }
    });
  }
};

// Google OAuth - Initiate OAuth flow
export const googleAuth = async (req, res) => {
  try {
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
    const API_PREFIX = process.env.API_PREFIX || '/api';
    
    if (!GOOGLE_CLIENT_ID) {
      return res.status(500).json({
        success: false,
        error: { message: 'Google OAuth não configurado no servidor' }
      });
    }

    // Generate state token for CSRF protection
    const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    // Store state in session or return it to client
    const redirectUri = `${FRONTEND_URL}${API_PREFIX}/auth/google/callback`;
    const scope = 'openid email profile';
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&state=${state}&access_type=offline&prompt=consent`;

    res.json({
      success: true,
      authUrl,
      state
    });
  } catch (error) {
    console.error('Google auth error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Erro ao iniciar autenticação Google' }
    });
  }
};

// Google OAuth Callback
export const googleCallback = async (req, res) => {
  try {
    const { code, state } = req.query;
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
    const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
    const API_PREFIX = process.env.API_PREFIX || '/api';

    if (!code) {
      return res.redirect(`${FRONTEND_URL}/login?error=google_auth_failed`);
    }

    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      return res.redirect(`${FRONTEND_URL}/login?error=google_not_configured`);
    }

    // Exchange code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${FRONTEND_URL}${API_PREFIX}/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      console.error('Token exchange failed:', await tokenResponse.text());
      return res.redirect(`${FRONTEND_URL}/login?error=token_exchange_failed`);
    }

    const tokens = await tokenResponse.json();
    const { access_token } = tokens;

    // Get user info from Google
    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    if (!userInfoResponse.ok) {
      return res.redirect(`${FRONTEND_URL}/login?error=user_info_failed`);
    }

    const googleUser = await userInfoResponse.json();
    const { id: googleId, email, name, picture } = googleUser;

    if (!email) {
      return res.redirect(`${FRONTEND_URL}/login?error=no_email`);
    }

    // Check if user exists by Google ID
    let [users] = await pool.query(`
      SELECT id, email, username, avatar, isauthorityagent, createdat, googleid
      FROM users
      WHERE googleid = ?
    `, [googleId]);

    let user = users[0];

    // If not found by Google ID, check by email
    if (!user) {
      [users] = await pool.query(`
        SELECT id, email, username, avatar, isauthorityagent, createdat, googleid
        FROM users
        WHERE email = ?
      `, [email]);

      user = users[0];

      // If user exists but doesn't have Google ID, link it
      if (user && !user.googleid) {
        await pool.query(`
          UPDATE users 
          SET googleid = ?, updatedat = NOW()
          WHERE id = ?
        `, [googleId, user.id]);
        user.googleid = googleId;
      }
    }

    // Create user if doesn't exist
    if (!user) {
      const username = name || email.split('@')[0];
      const [result] = await pool.query(`
        INSERT INTO users (email, username, avatar, googleid, createdat, updatedat)
        VALUES (?, ?, ?, ?, NOW(), NOW())
        RETURNING id
      `, [email, username, picture || null, googleId]);

      const userId = result.insertId || (result.length > 0 ? result[0].id : null);
      
      [users] = await pool.query(`
        SELECT id, email, username, avatar, isauthorityagent, createdat, googleid
        FROM users
        WHERE id = ?
      `, [userId]);
      user = users[0];
    } else {
      // Update avatar if from Google and user doesn't have one
      if (picture && !user.avatar) {
        await pool.query(`
          UPDATE users 
          SET avatar = ?, updatedat = NOW()
          WHERE id = ?
        `, [picture, user.id]);
        user.avatar = picture;
      }
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      username: user.username
    });

    // Redirect to frontend with token
    res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}`);
  } catch (error) {
    console.error('Google callback error:', error);
    const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
    res.redirect(`${FRONTEND_URL}/login?error=google_auth_error`);
  }
};

// Link Google account to existing user
export const linkGoogleAccount = async (req, res) => {
  try {
    const userId = req.userId;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: { message: 'Não autenticado' }
      });
    }

    const { code } = req.body;
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
    const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
    const API_PREFIX = process.env.API_PREFIX || '/api';

    if (!code) {
      return res.status(400).json({
        success: false,
        error: { message: 'Código de autorização não fornecido' }
      });
    }

    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      return res.status(500).json({
        success: false,
        error: { message: 'Google OAuth não configurado' }
      });
    }

    // Exchange code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${FRONTEND_URL}${API_PREFIX}/auth/google/link`,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      return res.status(400).json({
        success: false,
        error: { message: 'Erro ao validar código Google' }
      });
    }

    const tokens = await tokenResponse.json();
    const { access_token } = tokens;

    // Get user info from Google
    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    if (!userInfoResponse.ok) {
      return res.status(400).json({
        success: false,
        error: { message: 'Erro ao obter informações do Google' }
      });
    }

    const googleUser = await userInfoResponse.json();
    const { id: googleId, picture } = googleUser;

    // Check if Google ID is already linked to another account
    const [existing] = await pool.query(`
      SELECT id FROM users WHERE googleid = ? AND id != ?
    `, [googleId, userId]);

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        error: { message: 'Esta conta Google já está associada a outra conta' }
      });
    }

    // Get current user to check if they have an avatar
    const [currentUser] = await pool.query('SELECT avatar FROM users WHERE id = ?', [userId]);

    // Link Google account and update avatar if user doesn't have one
    let avatarUpdate = '';
    let avatarValue = [];
    if (picture && !currentUser[0]?.avatar) {
      avatarUpdate = ', avatar = ?';
      avatarValue = [picture];
    }

    await pool.query(`
      UPDATE users 
      SET googleid = ?${avatarUpdate}, updatedat = NOW()
      WHERE id = ?
    `, [googleId, ...avatarValue, userId]);

    res.json({
      success: true,
      message: 'Conta Google associada com sucesso',
      googlePicture: picture || null
    });
  } catch (error) {
    console.error('Link Google account error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Erro ao associar conta Google' }
    });
  }
};

// Send magic link
export const sendMagicLink = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email é obrigatório' }
      });
    }

    // Find user by email
    const [users] = await pool.query(`
      SELECT id, email FROM users WHERE email = ?
    `, [email]);

    // Don't reveal if user exists or not (security best practice)
    // Always return success message
    if (users.length === 0) {
      return res.json({
        success: true,
        message: 'Se o email existir, receberás um link de acesso'
      });
    }

    const user = users[0];

    // Generate magic link token
    const magicToken = generateMagicLinkToken(user.id, user.email);

    // Send email
    const emailResult = await sendMagicLinkEmail(user.email, magicToken);

    if (!emailResult.success) {
      console.error('Failed to send magic link email:', emailResult.error);
      // Still return success to not reveal if email failed
      return res.json({
        success: true,
        message: 'Se o email existir, receberás um link de acesso'
      });
    }

    res.json({
      success: true,
      message: 'Se o email existir, receberás um link de acesso'
    });
  } catch (error) {
    console.error('Magic link error:', error);
    // Always return success to not reveal errors
    res.json({
      success: true,
      message: 'Se o email existir, receberás um link de acesso'
    });
  }
};

// Verify magic link token
export const verifyMagicLink = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: { message: 'Token não fornecido' }
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = verifyMagicLinkToken(token);
    } catch (error) {
      return res.status(400).json({
        success: false,
        error: { message: 'Link inválido ou expirado. Solicita um novo link.' }
      });
    }

    const { userId, email } = decoded;

    // Verify user exists
    const [users] = await pool.query(`
      SELECT id, email, username, avatar, isauthorityagent, createdat
      FROM users 
      WHERE id = ? AND email = ?
    `, [userId, email]);

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Utilizador não encontrado' }
      });
    }

    const user = users[0];

    // Generate JWT token
    const jwtToken = generateToken({
      userId: user.id,
      email: user.email,
      username: user.username
    });

    res.json({
      success: true,
      token: jwtToken,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        avatarUrl: user.avatar,
        isAuthorityAgent: Boolean(user.isauthorityagent),
        createdAt: user.createdat
      }
    });
  } catch (error) {
    console.error('Verify magic link error:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Erro ao verificar link' }
    });
  }
};
