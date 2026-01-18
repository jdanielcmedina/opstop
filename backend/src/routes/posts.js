import express from 'express';
import multer from 'multer';
import { getPosts, createPost, updatePost } from '../controllers/PostsController.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Configure multer for file uploads
const MAX_UPLOAD_SIZE = parseInt(process.env.UPLOAD_MAX_SIZE) || 50 * 1024 * 1024; // Default 50MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_SIZE }
});

// GET /posts - public (with optional auth for reactions)
router.get('/', optionalAuth, getPosts);

// POST /posts - requires auth
router.post('/', authenticate, upload.single('image'), createPost);

// PUT /posts/:id - requires auth (update post, e.g., remove image)
router.put('/:id', authenticate, updatePost);

export default router;
