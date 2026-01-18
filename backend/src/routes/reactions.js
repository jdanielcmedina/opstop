import express from 'express';
import { toggleReaction, getPostReactions, getCommentReactions } from '../controllers/ReactionsController.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// POST /reactions - requires auth
router.post('/', authenticate, toggleReaction);

// GET /reactions/post/:postId - optional auth
router.get('/post/:postId', optionalAuth, getPostReactions);

// GET /reactions/comment/:commentId - optional auth
router.get('/comment/:commentId', optionalAuth, getCommentReactions);

export default router;