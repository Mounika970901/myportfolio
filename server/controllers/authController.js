import bcrypt from 'bcrypt';
import { Admin } from '../models/Admin.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { env } from '../config/env.js';
import {
  REFRESH_COOKIE,
  clearAuthCookies,
  generateCsrfToken,
  hashToken,
  parseDurationMs,
  setAuthCookies,
  setCsrfCookie,
  signAccessToken,
  signRefreshToken,
} from '../services/tokenService.js';
import { logActivity } from '../services/activityService.js';

const MAX_ACCOUNT_FAILURES = 5;
const BASE_LOCK_MS = 15 * 60 * 1000; // 15 minutes

// Precomputed dummy hash to equalize timing when email does not exist
const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO2i8k2m8cD6pE8qX6pL8z2w1J1i5uMGe';

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const admin = await Admin.findOne({ email });

  if (admin && admin.lockUntil && admin.lockUntil.getTime() > Date.now()) {
    const minutesLeft = Math.max(1, Math.ceil((admin.lockUntil.getTime() - Date.now()) / 60000));
    throw new ApiError(
      429,
      `Account temporarily locked due to repeated failed attempts. Try again in ${minutesLeft} minute${minutesLeft > 1 ? 's' : ''}.`,
      null,
      'ACCOUNT_LOCKED'
    );
  }

  const hashToCheck = admin ? admin.passwordHash : DUMMY_HASH;
  const isMatch = await bcrypt.compare(password, hashToCheck);

  if (!admin || !isMatch) {
    if (admin) {
      admin.failedLoginAttempts = (admin.failedLoginAttempts || 0) + 1;
      if (admin.failedLoginAttempts >= MAX_ACCOUNT_FAILURES) {
        // Progressive lockout: 15m, 30m, 60m capped at 2h
        const factor = Math.min(8, Math.pow(2, Math.floor((admin.failedLoginAttempts - MAX_ACCOUNT_FAILURES) / 3)));
        admin.lockUntil = new Date(Date.now() + Math.min(2 * 60 * 60 * 1000, BASE_LOCK_MS * factor));
      }
      await admin.save();
    }
    throw new ApiError(401, 'Invalid email or password.', null, 'INVALID_CREDENTIALS');
  }

  // Successful login: reset lock counters and issue cookies + rotated CSRF token
  const now = new Date();
  const accessToken = signAccessToken(admin);
  const refreshToken = signRefreshToken(admin);
  const refreshMaxAge = parseDurationMs(env.jwtRefreshExpiresIn, 7 * 24 * 60 * 60 * 1000);

  admin.failedLoginAttempts = 0;
  admin.lockUntil = null;
  admin.lastLoginAt = now;
  admin.sessions = admin.sessions.filter((s) => s.expiresAt > now).slice(-9);
  admin.sessions.push({
    tokenHash: hashToken(refreshToken),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
    ipAddress: req.ip || '',
    expiresAt: new Date(Date.now() + refreshMaxAge),
  });
  await admin.save();

  setAuthCookies(res, accessToken, refreshToken);
  const csrfToken = generateCsrfToken();
  setCsrfCookie(res, csrfToken);

  await logActivity({
    action: 'login',
    entityType: 'auth',
    entityId: admin._id,
    summary: `Admin signed in (${admin.email})`,
    adminEmail: admin.email,
  });

  res.status(200).json({
    success: true,
    admin: admin.toJSON(),
    csrfToken,
  });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE];
  if (refreshToken) {
    const refreshHash = hashToken(refreshToken);
    await Admin.updateOne(
      { 'sessions.tokenHash': refreshHash },
      { $pull: { sessions: { tokenHash: refreshHash } } }
    );
  }
  clearAuthCookies(res);
  res.status(200).json({ success: true, message: 'Signed out successfully.' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    admin: req.admin.toJSON(),
  });
});

