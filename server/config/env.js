import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const isProd = process.env.NODE_ENV === 'production';
const isVercel = Boolean(process.env.VERCEL);

function parseOrigins() {
  const vercelOrigins = [
    process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
    process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
    process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
  ].filter(Boolean);

  const raw = [
    process.env.CLIENT_URL || 'http://localhost:5173',
    ...vercelOrigins,
    ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : []),
  ];
  return [...new Set(raw.map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean))];
}

function parseSameSite() {
  // Vercel Services serve client and server on one domain, so "lax" works cleanly for cookies
  const fallback = isVercel ? 'lax' : isProd ? 'none' : 'lax';
  const val = (process.env.COOKIE_SAMESITE || fallback).toLowerCase();
  if (val === 'strict' || val === 'lax' || val === 'none') return val;
  return 'lax';
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  isVercel,
  port: Number(process.env.PORT) || 5000,
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  allowedOrigins: parseOrigins(),
  mongodbUri: process.env.MONGODB_URI || '',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || '',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || '',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProd,
  cookieSameSite: parseSameSite(),
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  cloudinaryFolder: process.env.CLOUDINARY_FOLDER || 'peethani-mounika-portfolio',
  redisUrl: process.env.REDIS_URL || '',
  githubToken: process.env.GITHUB_TOKEN || '',
  resendApiKey: process.env.RESEND_API_KEY || '',
  resendFromEmail: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
  contactToEmail: (process.env.CONTACT_TO_EMAIL || 'mounika120613@gmail.com').trim(),
  trustProxy: process.env.TRUST_PROXY !== undefined ? Number(process.env.TRUST_PROXY) || 0 : isVercel ? 1 : 0,
  loginRateLimitMax: Number(process.env.LOGIN_RATE_LIMIT_MAX) || 5,
  loginRateLimitWindowMs: Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  contactRateLimitMax: Number(process.env.CONTACT_RATE_LIMIT_MAX) || 8,
  contactRateLimitWindowMs: Number(process.env.CONTACT_RATE_LIMIT_WINDOW_MS) || 60 * 60 * 1000,
};

export function validateRequiredEnv() {
  const missing = [];
  if (!env.mongodbUri) missing.push('MONGODB_URI');
  if (!env.jwtAccessSecret) missing.push('JWT_ACCESS_SECRET');
  if (!env.jwtRefreshSecret) missing.push('JWT_REFRESH_SECRET');
  if (env.jwtAccessSecret && env.jwtAccessSecret === env.jwtRefreshSecret) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different values.');
  }
  if (env.cookieSameSite === 'none' && !env.cookieSecure) {
    throw new Error('COOKIE_SECURE must be true when COOKIE_SAMESITE is "none".');
  }
  if (missing.length > 0) {
    const msg = `Missing required environment variables: ${missing.join(', ')}`;
    if (env.isProd) {
      throw new Error(msg);
    }
    console.warn(`[env] Warning: ${msg}. Copy .env.example to server/.env and fill in values.`);
  }
}

export function isCloudinaryConfigured() {
  return Boolean(env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret);
}

export function isResendConfigured() {
  return Boolean(env.resendApiKey);
}

