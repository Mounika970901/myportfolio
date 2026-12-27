import { validationResult } from 'express-validator';
import { ApiError } from '../utils/apiError.js';
import { sanitizeObject } from '../utils/sanitize.js';

export function sanitizeBody(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  next();
}

export function handleValidation(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path || e.param,
      message: e.msg,
    }));
    return next(new ApiError(400, formatted[0].message, formatted, 'VALIDATION_ERROR'));
  }
  return next();
}

