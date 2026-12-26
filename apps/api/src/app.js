import express from 'express';
import cors from 'cors';
import compression from 'compression';
import path from 'node:path';
import fs from 'node:fs';
import { env } from './config/env.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import trailRoutes from './routes/trail.routes.js';
import activityRoutes from './routes/activity.routes.js';
import favouriteRoutes from './routes/favourite.routes.js';
import userRoutes from './routes/user.routes.js';
import trekRoutes from './routes/trek.routes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { rateLimit, sanitizeRequest, securityHeaders } from './middleware/security.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(securityHeaders);
  app.use(compression());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.webOrigins.includes('*') || env.webOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin is not allowed by CORS'));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(sanitizeRequest);

  fs.mkdirSync(env.uploadDir, { recursive: true });
  app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d', fallthrough: true }));

  app.use(
    '/api',
    rateLimit({ windowMs: 60 * 1000, max: 300, message: 'Too many requests, please slow down' }),
  );

  app.get('/', (req, res) => {
    res.json({
      name: 'TrailAtlas API',
      version: '1.0.0',
      documentation: '/api/health',
      endpoints: ['/api/auth', '/api/trails', '/api/favourites', '/api/activities', '/api/users', '/api/treks'],
      features: ['reviews', 'reports', 'weather', 'gpx', 'uploads', 'trek-mode', 'local-guide', 'sos'],
    });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/trails', trailRoutes);
  app.use('/api/activities', activityRoutes);
  app.use('/api/favourites', favouriteRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/treks', trekRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
