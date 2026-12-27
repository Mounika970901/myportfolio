import http from 'node:http';
import { pathToFileURL } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env, validateRequiredEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { connectRedis, disconnectRedis } from './config/redis.js';
import { initSocket } from './sockets/socket.js';
import { ensureCsrfToken, verifyCsrf } from './middleware/csrf.js';
import { sanitizeBody } from './middleware/validate.js';
import { generalApiLimiter, initRateLimiters } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import publicRoutes from './routes/publicRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

let serverlessInitPromise = null;

async function ensureServerlessReady() {
  if (!serverlessInitPromise) {
    serverlessInitPromise = (async () => {
      validateRequiredEnv();
      await connectDB();
      await connectRedis();
      initRateLimiters();
    })().catch((err) => {
      serverlessInitPromise = null;
      throw err;
    });
  }
  await serverlessInitPromise;
}

export function createApp({ autoConnect = false } = {}) {
  const app = express();

  if (env.trustProxy > 0) {
    app.set('trust proxy', env.trustProxy);
  }

  app.disable('x-powered-by');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false, // frontend served separately (Vercel)
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true); // curl / server-to-server
        const normalized = origin.replace(/\/+$/, '');
        if (env.allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Requested-With'],
      exposedHeaders: ['Retry-After'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeBody);
  app.use(ensureCsrfToken);
  if (autoConnect) {
    app.use('/api', async (_req, _res, next) => {
      try {
        await ensureServerlessReady();
        next();
      } catch (err) {
        next(err);
      }
    });
  }

  app.use('/api', generalApiLimiter);
  app.use('/api', verifyCsrf);

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'Peethani Mounika Portfolio CMS API',
      health: '/api/health',
    });
  });

  app.use('/api', publicRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

// Export Express app for Vercel's Express runtime (zero side effects on import)
const app = createApp({ autoConnect: env.isVercel });
export default app;

async function startServer() {
  validateRequiredEnv();
  await connectDB();
  await connectRedis();
  initRateLimiters();

  const localApp = createApp();
  const httpServer = http.createServer(localApp);
  initSocket(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`[server] Running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
    console.log(`[server] Allowed CORS origins: ${env.allowedOrigins.join(', ')}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[server] Received ${signal}. Shutting down gracefully...`);
    httpServer.close(async () => {
      await disconnectRedis();
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

// Only auto-start when executed directly (allows importing createApp in tests and default export on Vercel)
const isMainModule =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  startServer().catch((err) => {
    console.error('[server] Fatal startup error:', err.message);
    process.exit(1);
  });
}

