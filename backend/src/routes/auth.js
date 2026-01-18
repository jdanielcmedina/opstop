import express from 'express';
import {
  login,
  register,
  checkAuth,
  requestPasswordReset,
  resetPassword,
  googleAuth,
  googleCallback,
  linkGoogleAccount,
  sendMagicLink,
  verifyMagicLink
} from '../controllers/AuthController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// POST /auth/login
router.post('/login', login);

// POST /auth/register
router.post('/register', register);

// GET /auth/check - Check if user is authenticated
router.get('/check', checkAuth);

// GET /auth/google - Google OAuth - Get auth URL
router.get('/google', googleAuth);

// GET /auth/google/callback - Google OAuth callback
router.get('/google/callback', googleCallback);

// GET /auth/google/link - Google OAuth callback for linking account (just passes code to frontend)
router.get('/google/link', async (req, res) => {
  const { code, error } = req.query;
  const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

  if (error) {
    return res.send(`
      <html>
        <body>
          <script>
            window.opener.postMessage({ type: 'GOOGLE_LINK_ERROR', message: '${error}' }, '${FRONTEND_URL}');
            window.close();
          </script>
        </body>
      </html>
    `);
  }

  if (!code) {
    return res.send(`
      <html>
        <body>
          <script>
            window.opener.postMessage({ type: 'GOOGLE_LINK_ERROR', message: 'Código de autorização não fornecido' }, '${FRONTEND_URL}');
            window.close();
          </script>
        </body>
      </html>
    `);
  }

  // Send code to frontend
  return res.send(`
    <html>
      <body>
        <script>
          window.opener.postMessage({ type: 'GOOGLE_LINK_CODE', code: '${code}' }, '${FRONTEND_URL}');
          window.close();
        </script>
      </body>
    </html>
  `);
});

// POST /auth/google/link - Link Google account to existing user (requires auth)
router.post('/google/link', authenticate, linkGoogleAccount);

// POST /auth/forgot-password - Request password reset
router.post('/forgot-password', requestPasswordReset);

// POST /auth/reset-password - Reset password with token
router.post('/reset-password', resetPassword);

// POST /auth/magic-link - Send magic link
router.post('/magic-link', sendMagicLink);

// GET /auth/verify-magic-link - Verify magic link token
router.get('/verify-magic-link', verifyMagicLink);

export default router;
