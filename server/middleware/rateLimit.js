import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { getRedisClient } from '../config/redis.js';
import { env } from '../config/env.js';

function createStore(prefix) {
  const client = getRedisClient();
  if (!client) return undefined;
  try {
    return new RedisStore({
      prefix: `rl:${prefix}:`,
      sendCommand: (...args) => client.sendCommand(args),
    });
  } catch {
    return undefined;
  }
}

function makeLimiter({ prefix, windowMs, max, message, skipSuccessfulRequests = false }) {
  const store = createStore(prefix);
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests,
    ...(store ? { store } : {}),
    handler: (_req, res) => {
      const retryAfter = res.getHeader('Retry-After');
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        message,
        retryAfterSeconds: retryAfter ? Number(retryAfter) : Math.ceil(windowMs / 1000),
      });
    },
  });
}

// Create instances at module load (memory fallback); call initRateLimiters() after Redis connects
// so production automatically binds to the shared Redis store at startup, never inside a request handler.
let activeLoginLimiter = makeLimiter({
  prefix: 'admin-login',
  windowMs: env.loginRateLimitWindowMs,
  max: env.loginRateLimitMax,
  skipSuccessfulRequests: true,
  message: 'Too many failed login attempts. Please wait 15 minutes before trying again.',
});

let activeContactLimiter = makeLimiter({
  prefix: 'contact',
  windowMs: env.contactRateLimitWindowMs,
  max: env.contactRateLimitMax,
  message: 'Too many messages sent from this IP. Please try again later.',
});

let activeGithubLimiter = makeLimiter({
  prefix: 'github-import',
  windowMs: 10 * 60 * 1000,
  max: 30,
  message: 'GitHub import rate limit reached. Please wait a few minutes.',
});

let activeApiLimiter = makeLimiter({
  prefix: 'api',
  windowMs: 60 * 1000,
  max: 180,
  message: 'Too many requests. Please slow down.',
});

export function initRateLimiters() {
  // Memory fallback limiters are already instantiated at module load;
  // only rebuild when a shared Redis client is connected.
  if (!getRedisClient()) return;
  activeLoginLimiter = makeLimiter({
    prefix: 'admin-login',
    windowMs: env.loginRateLimitWindowMs,
    max: env.loginRateLimitMax,
    skipSuccessfulRequests: true,
    message: 'Too many failed login attempts. Please wait 15 minutes before trying again.',
  });
  activeContactLimiter = makeLimiter({
    prefix: 'contact',
    windowMs: env.contactRateLimitWindowMs,
    max: env.contactRateLimitMax,
    message: 'Too many messages sent from this IP. Please try again later.',
  });
  activeGithubLimiter = makeLimiter({
    prefix: 'github-import',
    windowMs: 10 * 60 * 1000,
    max: 30,
    message: 'GitHub import rate limit reached. Please wait a few minutes.',
  });
  activeApiLimiter = makeLimiter({
    prefix: 'api',
    windowMs: 60 * 1000,
    max: 180,
    message: 'Too many requests. Please slow down.',
  });
}

export const loginRateLimiter = (req, res, next) => activeLoginLimiter(req, res, next);
export const contactRateLimiter = (req, res, next) => activeContactLimiter(req, res, next);
export const githubImportRateLimiter = (req, res, next) => activeGithubLimiter(req, res, next);
export const generalApiLimiter = (req, res, next) => activeApiLimiter(req, res, next);
