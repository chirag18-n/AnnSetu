import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import donationRoutes from './routes/donationRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import locationRoutes from './routes/locationRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { listCommunityAreas } from './controllers/locationController.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const configuredOrigins = env.clientUrl
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const devOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
  const allowedOrigins = env.isProduction
    ? configuredOrigins
    : Array.from(new Set([...configuredOrigins, ...devOrigins]));

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalizedOrigin = origin.replace(/\/+$/, '');
        if (allowedOrigins.includes(normalizedOrigin)) {
          return callback(null, true);
        }
        const err = new Error('Origin not allowed by CORS policy.');
        err.statusCode = 403;
        return callback(err);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

  app.get('/api/health', (_req, res) => {
    const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const dbStatus = dbStates[mongoose.connection.readyState] || 'unknown';
    res.json({
      status: 'ok',
      service: 'AnnSetu API',
      tagline: 'No Food Wasted. No One Forgotten.',
      database: dbStatus,
      mode: env.useInMemoryDb ? 'in-memory-dev' : 'persistent',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/donations', donationRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/locations', locationRoutes);
  app.get('/api/community-areas', listCommunityAreas);
  app.use('/api/dashboard', dashboardRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
