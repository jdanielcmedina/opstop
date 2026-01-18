import express from 'express';
import multer from 'multer';
import { 
  getMyProfile, 
  updateMyProfile, 
  getUserProfile, 
  getUserByEmail, 
  getUsers,
  requestPasswordChange,
  confirmPasswordChange,
  requestEmailChange,
  confirmEmailChange,
  unlinkGoogleAccount
} from '../controllers/UsersController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Configure multer for avatar uploads
const MAX_UPLOAD_SIZE = parseInt(process.env.UPLOAD_MAX_SIZE) || 5 * 1024 * 1024; // Default 5MB for avatars
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_SIZE }
});

// IMPORTANT: More specific routes must come BEFORE generic routes

// GET /users/me - requires auth
router.get('/me', authenticate, getMyProfile);

// PUT /users/me - requires auth
router.put('/me', authenticate, upload.single('avatar'), updateMyProfile);

// POST /users/me/password - Request password change (sends confirmation email)
router.post('/me/password', authenticate, requestPasswordChange);

// GET /users/me/password/confirm - Confirm password change
router.get('/me/password/confirm', confirmPasswordChange);

// POST /users/me/email - Request email change (sends confirmation email)
router.post('/me/email', authenticate, requestEmailChange);

// GET /users/me/email/confirm - Confirm email change
router.get('/me/email/confirm', confirmEmailChange);

// DELETE /users/me/google - requires auth
router.delete('/me/google', authenticate, unlinkGoogleAccount);

// GET /users/email/:email - public
router.get('/email/:email', getUserByEmail);

// GET /users/:id - public
router.get('/:id', getUserProfile);

// GET /users - public
router.get('/', getUsers);

export default router;