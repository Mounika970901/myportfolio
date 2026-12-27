import crypto from 'node:crypto';
import { ApiError } from '../utils/apiError.js';
import { CSRF_COOKIE, generateCsrfToken, setCsrfCookie } from '../services/tokenService.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Ensures the browser always has a double-submit CSRF token cookie available.
 */
export function ensureCsrfToken(req, res, next) {
  if (!req.cookies?.[CSRF_COOKIE]) {
    const token = generateCsrfToken();
    setCsrfCookie(res, token);
    req.csrfTokenValue = token;
  } else {
    req.csrfTokenValue = req.cookies[CSRF_COOKIE];
  }
  next();
}

/**
 * Verifies X-CSRF-Token header matches the pm_csrf cookie on state-changing requests.
 */
export function verifyCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || !timingSafeEqualStr(cookieToken, String(headerToken))) {
    return next(
      new ApiError(
        403,
        'Invalid or missing security (CSRF) token. Please refresh the page and try again.',
        null,
        'CSRF_INVALID'
      )
    );
  }
  return next();
}

