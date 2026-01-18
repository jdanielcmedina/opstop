import pool from '../config/database.js';
import bcrypt from 'bcryptjs';
import { StorageService } from '../services/StorageService.js';
import { generatePasswordChangeToken, verifyPasswordChangeToken, generateEmailChangeToken, verifyEmailChangeToken } from '../utils/jwt.js';
import { sendPasswordChangeConfirmationEmail, sendEmailChangeConfirmationEmail, sendEmailChangeNotificationEmail } from '../services/EmailService.js';

export const getMyProfile = async (req, res) => {
  try {
    const userId = req.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    // Try both INT and STRING formats
    let [users] = await pool.query(`
      SELECT id, email, username, avatar, isauthorityagent, createdat, updatedat, googleid
      FROM users 
      WHERE id = ?
    `, [userId]);

    if (users.length === 0 && !isNaN(userId)) {
      [users] = await pool.query(`
        SELECT id, email, username, avatar, isauthorityagent, createdat, updatedat, googleid
        FROM users 
        WHERE id = ?
      `, [String(userId)]);
    }

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Utilizador não encontrado' } 
      });
    }

    const user = users[0];

    res.json({
      success: true,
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
  } catch (error) {
    console.error('Error getting my profile:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao buscar perfil' } 
    });
  }
};

export const updateMyProfile = async (req, res) => {
  try {
    const userId = req.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    const { username, avatar, favoriteDistricts, useGooglePicture } = req.body;

    const updates = {};

    // Handle avatar file upload
    if (req.file) {
      const uploadResult = StorageService.uploadFile(req.file, 'image');
      if (uploadResult.success) {
        // Delete old avatar if exists
        const [currentUser] = await pool.query('SELECT avatar FROM users WHERE id = ?', [userId]);
        if (currentUser.length > 0 && currentUser[0].avatar) {
          StorageService.deleteFile(currentUser[0].avatar);
        }
        updates.avatar = uploadResult.url;
      } else {
        return res.status(400).json({ 
          success: false, 
          error: { message: uploadResult.error || 'Erro ao fazer upload do avatar' } 
        });
      }
    } else if (useGooglePicture) {
      // Get Google picture from user's Google account
      const [userData] = await pool.query('SELECT googleid FROM users WHERE id = ?', [userId]);
      if (userData.length > 0 && userData[0].googleid) {
        // We need to get the picture from Google - for now, just note it
        // The picture should already be in avatar if user logged in via Google
        // This is just a placeholder - actual implementation would fetch from Google
      }
    } else if (avatar !== undefined) {
      // Avatar URL provided directly (e.g., Google picture URL)
      updates.avatar = avatar;
    }

    if (username !== undefined) updates.username = username;
    if (favoriteDistricts !== undefined) {
      updates.favoriteDistricts = typeof favoriteDistricts === 'string' 
        ? favoriteDistricts 
        : JSON.stringify(favoriteDistricts);
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Nenhum campo para atualizar' } 
      });
    }

    // Build update clause for PostgreSQL
    const updateFields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const updateValues = Object.values(updates);
    
    // Add updatedat = NOW()
    const finalSetClause = `${updateFields}, updatedat = NOW()`;
    const finalValues = [...updateValues, userId];

    await pool.query(`UPDATE users SET ${finalSetClause} WHERE id = ?`, finalValues);

    // Get updated user data
    const [updatedUsers] = await pool.query(`
      SELECT id, email, username, avatar, isauthorityagent, createdat, updatedat, googleid
      FROM users WHERE id = ?
    `, [userId]);

    const updatedUser = updatedUsers[0];

    res.json({ 
      success: true, 
      message: 'Perfil atualizado',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        username: updatedUser.username,
        avatarUrl: updatedUser.avatar,
        isAuthorityAgent: Boolean(updatedUser.isauthorityagent),
        createdAt: updatedUser.createdat,
        updatedAt: updatedUser.updatedat,
        hasGoogleAccount: Boolean(updatedUser.googleid)
      }
    });
  } catch (error) {
    console.error('Error updating my profile:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao atualizar perfil' } 
    });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const searchId = isNaN(id) ? id : parseInt(id);
    
    let [users] = await pool.query(`
      SELECT id, email, username, avatar, isauthorityagent, createdat, updatedat
      FROM users 
      WHERE id = ?
    `, [searchId]);

    if (users.length === 0 && !isNaN(id)) {
      [users] = await pool.query(`
        SELECT id, email, username, avatar, isauthorityagent, createdat, updatedat
        FROM users 
        WHERE id = ?
      `, [id]);
    }

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Utilizador não encontrado' } 
      });
    }

    const user = users[0];

    res.json({
      success: true,
      user: {
        id: user.id,
        // Email removed for GDPR compliance - only available in own profile
        username: user.username,
        avatarUrl: user.avatar,
        isAuthorityAgent: Boolean(user.isauthorityagent),
        createdAt: user.createdat,
        updatedAt: user.updatedat
      }
    });
  } catch (error) {
    console.error('Error getting user profile:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao buscar perfil' } 
    });
  }
};

export const getUserByEmail = async (req, res) => {
  try {
    const { email } = req.params;

    const [users] = await pool.query(`
      SELECT id, email, username, avatar, isauthorityagent, createdat, updatedat
      FROM users 
      WHERE email = ?
    `, [email]);

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Utilizador não encontrado' } 
      });
    }

    const user = users[0];

    res.json({
      success: true,
      user: {
        id: user.id,
        // Email removed for GDPR compliance - only available in own profile
        username: user.username,
        avatarUrl: user.avatar,
        isAuthorityAgent: Boolean(user.isauthorityagent),
        createdAt: user.createdat,
        updatedAt: user.updatedat
      }
    });
  } catch (error) {
    console.error('Error getting user by email:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao buscar utilizador' } 
    });
  }
};

export const getUsers = async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const [users] = await pool.query(`
      SELECT id, email, username, avatar, isauthorityagent, createdat, updatedat
      FROM users 
      ORDER BY createdat DESC
      LIMIT ? OFFSET ?
    `, [parseInt(limit), parseInt(offset)]);

    res.json({
      success: true,
      users: users.map(user => ({
        id: user.id,
        // Email removed for GDPR compliance - only available in own profile
        username: user.username,
        avatarUrl: user.avatar,
        isAuthorityAgent: Boolean(user.isauthorityagent),
        createdAt: user.createdat,
        updatedAt: user.updatedat
      }))
    });
  } catch (error) {
    console.error('Error getting users:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao buscar utilizadores' } 
    });
  }
};

// Request password change (sends confirmation email)
export const requestPasswordChange = async (req, res) => {
  try {
    const userId = req.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    const { newPassword } = req.body;

    if (!newPassword) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Nova password é obrigatória' } 
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'A nova password deve ter pelo menos 8 caracteres' } 
      });
    }

    // Get user
    const [users] = await pool.query(`
      SELECT id, email FROM users WHERE id = ?
    `, [userId]);

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Utilizador não encontrado' } 
      });
    }

    const user = users[0];

    // Generate confirmation token (includes hashed password)
    const hashedPassword = await bcrypt.hash(newPassword.trim(), 10);
    const confirmToken = generatePasswordChangeToken(user.id, user.email, hashedPassword);

    // Send confirmation email
    const emailResult = await sendPasswordChangeConfirmationEmail(user.email, confirmToken);

    if (!emailResult.success) {
      console.error('Failed to send password change confirmation email:', emailResult.error);
      return res.status(500).json({ 
        success: false, 
        error: { message: 'Erro ao enviar email de confirmação' } 
      });
    }

    res.json({ 
      success: true, 
      message: 'Email de confirmação enviado. Verifica a tua caixa de entrada.' 
    });
  } catch (error) {
    console.error('Error requesting password change:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao processar pedido' } 
    });
  }
};

// Confirm password change
export const confirmPasswordChange = async (req, res) => {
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
      decoded = verifyPasswordChangeToken(token);
    } catch (error) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Link inválido ou expirado. Solicita uma nova alteração.' } 
      });
    }

    const { userId, email, newPassword } = decoded;

    // Verify user exists
    const [users] = await pool.query(`
      SELECT id, email FROM users WHERE id = ? AND email = ?
    `, [userId, email]);

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Utilizador não encontrado' } 
      });
    }

    // Update password
    await pool.query(`
      UPDATE users 
      SET password = ?, updatedat = NOW()
      WHERE id = ?
    `, [newPassword, userId]);

    console.log(`Password changed successfully for user ${userId} (${email})`);

    res.json({ 
      success: true, 
      message: 'Password alterada com sucesso!' 
    });
  } catch (error) {
    console.error('Error confirming password change:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao confirmar alteração de password' } 
    });
  }
};

// Request email change (sends confirmation email)
export const requestEmailChange = async (req, res) => {
  try {
    const userId = req.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    const { newEmail } = req.body;

    if (!newEmail) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Novo email é obrigatório' } 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Email inválido' } 
      });
    }

    // Get user
    const [users] = await pool.query(`
      SELECT id, email FROM users WHERE id = ?
    `, [userId]);

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Utilizador não encontrado' } 
      });
    }

    const user = users[0];

    // Check if new email is the same as current
    if (user.email.toLowerCase() === newEmail.trim().toLowerCase()) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'O novo email é igual ao atual' } 
      });
    }

    // Check if new email already exists
    const [existingUsers] = await pool.query(`
      SELECT id FROM users WHERE email = ? AND id != ?
    `, [newEmail.trim(), userId]);

    if (existingUsers.length > 0) {
      return res.status(409).json({ 
        success: false, 
        error: { message: 'Este email já está em uso' } 
      });
    }

    // Generate confirmation token
    const confirmToken = generateEmailChangeToken(user.id, user.email, newEmail.trim());

    // Send notification email to current email
    const notificationResult = await sendEmailChangeNotificationEmail(user.email, newEmail.trim());
    if (!notificationResult.success) {
      console.error('Failed to send email change notification to current email:', notificationResult.error);
      // Continue anyway - notification is not critical
    }

    // Send confirmation email to new email address
    const emailResult = await sendEmailChangeConfirmationEmail(user.email, newEmail.trim(), confirmToken);

    if (!emailResult.success) {
      console.error('Failed to send email change confirmation email:', emailResult.error);
      return res.status(500).json({ 
        success: false, 
        error: { message: 'Erro ao enviar email de confirmação' } 
      });
    }

    res.json({ 
      success: true, 
      message: 'Email de confirmação enviado para o novo endereço. Verifica a tua caixa de entrada.' 
    });
  } catch (error) {
    console.error('Error requesting email change:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao processar pedido' } 
    });
  }
};

// Confirm email change
export const confirmEmailChange = async (req, res) => {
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
      decoded = verifyEmailChangeToken(token);
    } catch (error) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Link inválido ou expirado. Solicita uma nova alteração.' } 
      });
    }

    const { userId, currentEmail, newEmail } = decoded;

    // Verify user exists and email matches
    const [users] = await pool.query(`
      SELECT id, email FROM users WHERE id = ? AND email = ?
    `, [userId, currentEmail]);

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Utilizador não encontrado ou email já foi alterado' } 
      });
    }

    // Check if new email already exists (double check)
    const [existingUsers] = await pool.query(`
      SELECT id FROM users WHERE email = ? AND id != ?
    `, [newEmail, userId]);

    if (existingUsers.length > 0) {
      return res.status(409).json({ 
        success: false, 
        error: { message: 'Este email já está em uso' } 
      });
    }

    // Update email
    await pool.query(`
      UPDATE users 
      SET email = ?, updatedat = NOW()
      WHERE id = ?
    `, [newEmail, userId]);

    console.log(`Email changed successfully for user ${userId} from ${currentEmail} to ${newEmail}`);

    res.json({ 
      success: true, 
      message: 'Email alterado com sucesso!',
      email: newEmail
    });
  } catch (error) {
    console.error('Error confirming email change:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao confirmar alteração de email' } 
    });
  }
};

// Unlink Google account
export const unlinkGoogleAccount = async (req, res) => {
  try {
    const userId = req.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    // Get user
    const [users] = await pool.query(`
      SELECT id, password, googleid FROM users WHERE id = ?
    `, [userId]);

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Utilizador não encontrado' } 
      });
    }

    const user = users[0];

    // Check if user has Google account linked
    if (!user.googleid) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Não tens uma conta Google associada' } 
      });
    }

    // Check if user has password (must have at least one auth method)
    if (!user.password) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Não podes dissociar a conta Google sem ter uma password definida' } 
      });
    }

    // Unlink Google account
    await pool.query(`
      UPDATE users 
      SET googleid = NULL, updatedat = NOW()
      WHERE id = ?
    `, [userId]);

    res.json({ 
      success: true, 
      message: 'Conta Google dissociada com sucesso' 
    });
  } catch (error) {
    console.error('Error unlinking Google account:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao dissociar conta Google' } 
    });
  }
};