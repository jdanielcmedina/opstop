import express from 'express';
import multer from 'multer';
import { getComments, createComment, updateComment, deleteComment } from '../controllers/CommentsController.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Configure multer for file uploads
const MAX_UPLOAD_SIZE = parseInt(process.env.UPLOAD_MAX_SIZE) || 50 * 1024 * 1024; // Default 50MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_SIZE }
});

// GET /comments/post/:postId - public
router.get('/post/:postId', optionalAuth, getComments);

// POST /comments - requires auth
router.post('/', authenticate, upload.single('image'), createComment);

// PUT /comments/:id - requires auth
router.put('/:id', authenticate, updateComment);

// DELETE /comments/:id - requires auth
router.delete('/:id', authenticate, deleteComment);

export default router;