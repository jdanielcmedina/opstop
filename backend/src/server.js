import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Import routes
import postsRoutes from './routes/posts.js';
import commentsRoutes from './routes/comments.js';
import reactionsRoutes from './routes/reactions.js';
import usersRoutes from './routes/users.js';
import authRoutes from './routes/auth.js';
import reportsRoutes from './routes/reports.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
// Parse CORS origins (comma-separated). In development, localhost is always allowed.
const corsOrigins = process.env.CORS_ORIGINS 
  ? process.env.CORS_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
  : (process.env.CORS_ORIGIN ? [process.env.CORS_ORIGIN] : []);

const isDev = process.env.NODE_ENV !== 'production';

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (corsOrigins.includes('*')) return callback(null, true);
    if (corsOrigins.includes(origin)) return callback(null, true);
    // Em desenvolvimento: aceitar localhost e 127.0.0.1 em qualquer porta
    if (isDev && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    callback(null, false);
  },
  credentials: true,
  optionsSuccessStatus: 200
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API prefix configuration
const API_PREFIX = process.env.API_PREFIX || '/api';

// Serve static files from uploads directory (under /api/uploads)
app.use(`${API_PREFIX}/uploads`, express.static(path.join(__dirname, '../storage/uploads')));

// API Routes - mount under /api prefix
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/posts`, postsRoutes);
app.use(`${API_PREFIX}/comments`, commentsRoutes);
app.use(`${API_PREFIX}/reactions`, reactionsRoutes);
app.use(`${API_PREFIX}/users`, usersRoutes);
app.use(`${API_PREFIX}/reports`, reportsRoutes);

// Health check also under /api
app.get(`${API_PREFIX}/health`, async (req, res) => {
  try {
    // Test database connection
    const pool = (await import('./config/database.js')).default;
    await pool.query('SELECT 1', []);
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      database: 'connected'
    });
  } catch (error) {
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      database: 'not_configured'
    });
  }
});

// Serve frontend static files (must be before 404 handler)
const frontendPath = path.join(__dirname, '../public');
app.use(express.static(frontendPath));

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res, next) => {
  // Skip if it's an API route
  if (req.path.startsWith(API_PREFIX)) {
    return next();
  }
  // Serve index.html for SPA routing
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: {
      message: err.message || 'Erro interno do servidor'
    }
  });
});

// 404 handler for API routes only
app.use((req, res) => {
  if (req.path.startsWith(API_PREFIX)) {
    res.status(404).json({
      success: false,
      error: { message: 'Rota não encontrada' }
    });
  } else {
    // Frontend route - already handled by SPA fallback
    res.status(404).sendFile(path.join(frontendPath, 'index.html'));
  }
});

app.listen(PORT, () => {
  console.log(`🚀 OpStop API Express running on port ${PORT}`);
});