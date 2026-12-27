import { env } from '../config/env.js';

export function notFoundHandler(req, res, _next) {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected error occurred.';
  let code = err.code || 'SERVER_ERROR';
  let details = err.details || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier format.';
    code = 'INVALID_ID';
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'record';
    message = `A record with this ${field} already exists.`;
    code = 'DUPLICATE_ENTRY';
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const msgs = Object.values(err.errors || {}).map((e) => e.message);
    message = msgs[0] || 'Validation failed.';
    code = 'VALIDATION_ERROR';
    details = msgs;
  }

  // Multer file size / count errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'File is too large. Images max 5 MB, PDFs max 10 MB.';
    code = 'FILE_TOO_LARGE';
  } else if (err.code === 'LIMIT_FILE_COUNT') {
    statusCode = 400;
    message = 'Too many files uploaded at once (max 10).';
    code = 'TOO_MANY_FILES';
  }

  // JSON parse error
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in request body.';
    code = 'INVALID_JSON';
  }

  // CORS rejection
  if (message === 'Not allowed by CORS') {
    statusCode = 403;
    code = 'CORS_BLOCKED';
  }

  if (statusCode >= 500 && env.isProd) {
    console.error('[error]', err);
    message = 'An internal server error occurred.';
    details = null;
  } else if (statusCode >= 500) {
    console.error('[error]', err);
  }

  res.status(statusCode).json({
    success: false,
    code,
    message,
    ...(details ? { details } : {}),
  });
}

