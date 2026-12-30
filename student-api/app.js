const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { getAllowedOrigins } = require('./config/env');
const { connectDB, getDbState, isDbConnected } = require('./config/db');
const sanitizeMiddleware = require('./middleware/sanitizeMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const AppError = require('./utils/appError');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');

const ensureDbMiddleware = async (_req, _res, next) => {
  try {
    if (!isDbConnected()) {
      await connectDB(process.env.MONGODB_URI);
    }
    return next();
  } catch (error) {
    console.error('[DB_CONNECTION_ERROR]', error.message);
    return next(new AppError('Database connection unavailable. Please try again later.', 503));
  }
};

const createApp = () => {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers
  app.use(helmet());

  // CORS allowlist configuration (evaluated dynamically against CLIENT_URL)
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no Origin header (e.g. curl, Postman, server-to-server, tests)
        if (!origin) {
          return callback(null, true);
        }
        const normalizedOrigin = origin.trim().replace(/\/+$/, '');
        if (getAllowedOrigins().includes(normalizedOrigin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS_ORIGIN_DENIED'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );

  // General API rate limit
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests. Please try again later.'
    }
  });
  app.use('/api', apiLimiter);

  // Body parsing with size limits
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  // NoSQL injection & prototype pollution sanitization
  app.use(sanitizeMiddleware);

  // Health endpoint (verifies genuine MongoDB connection in serverless & local modes)
  app.get('/health', async (_req, res) => {
    if (!isDbConnected() && process.env.MONGODB_URI) {
      try {
        await connectDB(process.env.MONGODB_URI);
      } catch (error) {
        console.error('[HEALTH_DB_ERROR]', error.message);
      }
    }

    const database = getDbState();
    const healthy = database === 'connected';
    return res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'error',
      database
    });
  });

  // Ensure MongoDB connection is ready (cached for serverless invocations) for API routes.
  app.use('/api', ensureDbMiddleware);

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/students', studentRoutes);

  // 404 & centralized error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

module.exports = { createApp };
