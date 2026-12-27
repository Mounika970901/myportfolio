import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const ACCESS_COOKIE = 'pm_access';
export const REFRESH_COOKIE = 'pm_refresh';
export const CSRF_COOKIE = 'pm_csrf';

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function signAccessToken(admin) {
  return jwt.sign(
    {
      sub: admin._id.toString(),
      email: admin.email,
      role: admin.role || 'admin',
      type: 'access',
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

export function signRefreshToken(admin) {
  return jwt.sign(
    {
      sub: admin._id.toString(),
      jti: crypto.randomUUID(),
      type: 'refresh',
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
}

export function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.jwtAccessSecret);
  if (payload.type !== 'access') throw new Error('Invalid token type');
  return payload;
}

export function verifyRefreshToken(token) {
  const payload = jwt.verify(token, env.jwtRefreshSecret);
  if (payload.type !== 'refresh') throw new Error('Invalid token type');
  return payload;
}

export function parseDurationMs(spec, fallbackMs) {
  if (!spec || typeof spec !== 'string') return fallbackMs;
  const match = spec.trim().match(/^(\d+)([smhd])$/i);
  if (!match) return fallbackMs;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return value * (multipliers[unit] || 1000);
}

function baseCookieOptions(httpOnly) {
  const opts = {
    httpOnly,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
  };
  if (env.cookieDomain) {
    opts.domain = env.cookieDomain;
  }
  return opts;
}

export function setAuthCookies(res, accessToken, refreshToken) {
  const accessMaxAge = parseDurationMs(env.jwtAccessExpiresIn, 15 * 60 * 1000);
  const refreshMaxAge = parseDurationMs(env.jwtRefreshExpiresIn, 7 * 24 * 60 * 60 * 1000);

  res.cookie(ACCESS_COOKIE, accessToken, {
    ...baseCookieOptions(true),
    maxAge: accessMaxAge,
  });

  res.cookie(REFRESH_COOKIE, refreshToken, {
    ...baseCookieOptions(true),
    maxAge: refreshMaxAge,
  });
}

export function setCsrfCookie(res, token) {
  res.cookie(CSRF_COOKIE, token, {
    ...baseCookieOptions(false),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res) {
  res.clearCookie(ACCESS_COOKIE, baseCookieOptions(true));
  res.clearCookie(REFRESH_COOKIE, baseCookieOptions(true));
}

