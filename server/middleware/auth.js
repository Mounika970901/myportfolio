import { Admin } from '../models/Admin.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearAuthCookies,
  hashToken,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  parseDurationMs,
} from '../services/tokenService.js';
import { env } from '../config/env.js';

/**
 * Authenticates admin requests via HTTP-only access token cookie.
 * Seamlessly rotates using the refresh token cookie if the access token expired
 * so browser refreshes keep the admin persistently logged in.
 */
export const requireAdmin = asyncHandler(async (req, res, next) => {
  const accessToken = req.cookies?.[ACCESS_COOKIE];
  const refreshToken = req.cookies?.[REFRESH_COOKIE];

  if (accessToken) {
    try {
      const payload = verifyAccessToken(accessToken);
      const admin = await Admin.findById(payload.sub);
      if (admin && admin.role === 'admin') {
        req.admin = admin;
        return next();
      }
    } catch {
      // Fall through to refresh cookie check
    }
  }

  if (!refreshToken) {
    throw new ApiError(401, 'Authentication required. Please sign in.', null, 'AUTH_REQUIRED');
  }

  let refreshPayload;
  try {
    refreshPayload = verifyRefreshToken(refreshToken);
  } catch {
    clearAuthCookies(res);
    throw new ApiError(401, 'Session expired. Please sign in again.', null, 'SESSION_EXPIRED');
  }

  const refreshHash = hashToken(refreshToken);
  const admin = await Admin.findById(refreshPayload.sub);
  if (!admin || admin.role !== 'admin') {
    clearAuthCookies(res);
    throw new ApiError(401, 'Authentication required. Please sign in.', null, 'AUTH_REQUIRED');
  }

  const now = new Date();
  const validSession = admin.sessions.find(
    (s) => s.tokenHash === refreshHash && s.expiresAt > now
  );

  if (!validSession) {
    // Possible refresh token reuse — purge expired sessions and reject
    admin.sessions = admin.sessions.filter((s) => s.expiresAt > now);
    await admin.save();
    clearAuthCookies(res);
    throw new ApiError(401, 'Session is no longer valid. Please sign in again.', null, 'SESSION_INVALID');
  }

  // Rotate refresh token
  const newAccessToken = signAccessToken(admin);
  const newRefreshToken = signRefreshToken(admin);
  const newHash = hashToken(newRefreshToken);
  const refreshMaxAge = parseDurationMs(env.jwtRefreshExpiresIn, 7 * 24 * 60 * 60 * 1000);

  admin.sessions = admin.sessions
    .filter((s) => s.tokenHash !== refreshHash && s.expiresAt > now)
    .slice(-9); // cap active sessions per admin
  admin.sessions.push({
    tokenHash: newHash,
    userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
    ipAddress: req.ip || '',
    expiresAt: new Date(Date.now() + refreshMaxAge),
  });
  await admin.save();

  setAuthCookies(res, newAccessToken, newRefreshToken);
  req.admin = admin;
  return next();
});

