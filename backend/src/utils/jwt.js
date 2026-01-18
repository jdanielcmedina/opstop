import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
// JWT_EXPIRATION is in seconds, convert to string format for jwt.sign
const JWT_EXPIRATION = process.env.JWT_EXPIRATION || 86400; // Default 24 hours
const JWT_EXPIRY = `${Math.floor(JWT_EXPIRATION / 86400)}d`; // Convert seconds to days

export const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

/**
 * Generate password reset token (expires in 1 hour)
 */
export const generatePasswordResetToken = (userId, email) => {
  return jwt.sign(
    { userId, email, type: 'password_reset' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
};

/**
 * Verify password reset token
 */
export const verifyPasswordResetToken = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'password_reset') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

/**
 * Generate magic link token (expires in 15 minutes)
 */
export const generateMagicLinkToken = (userId, email) => {
  return jwt.sign(
    { userId, email, type: 'magic_link' },
    JWT_SECRET,
    { expiresIn: '15m' }
  );
};

/**
 * Verify magic link token
 */
export const verifyMagicLinkToken = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'magic_link') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

/**
 * Generate password change confirmation token (expires in 1 hour)
 */
export const generatePasswordChangeToken = (userId, email, newPassword) => {
  return jwt.sign(
    { userId, email, newPassword, type: 'password_change' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
};

/**
 * Verify password change token
 */
export const verifyPasswordChangeToken = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'password_change') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

/**
 * Generate email change confirmation token (expires in 24 hours)
 */
export const generateEmailChangeToken = (userId, currentEmail, newEmail) => {
  return jwt.sign(
    { userId, currentEmail, newEmail, type: 'email_change' },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

/**
 * Verify email change token
 */
export const verifyEmailChangeToken = (token) => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== 'email_change') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};
