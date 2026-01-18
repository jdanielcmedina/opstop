import express from 'express';
import { createReport } from '../controllers/ReportsController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// POST /reports - requires auth
router.post('/', authenticate, createReport);

export default router;
