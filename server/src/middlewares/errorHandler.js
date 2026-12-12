import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { sendError } from '../utils/ApiResponse.js';

/**
 * Central Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const details = {};
    for (const issue of err.issues) {
      details[issue.path.join('.') || 'root'] = issue.message;
    }
    return sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed', details);
  }

  // Mongoose invalid ObjectId
  if (err?.name === 'CastError') {
    return sendError(res, 400, 'INVALID_ID', `Invalid ${err.path}: ${err.value}`);
  }

  // Mongoose validation error
  if (err?.name === 'ValidationError') {
    const details = {};
    for (const [key, val] of Object.entries(err.errors || {})) {
      details[key] = val.message;
    }
    return sendError(res, 400, 'VALIDATION_ERROR', 'Database validation failed', details);
  }

  // MongoDB duplicate key
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return sendError(res, 409, 'DUPLICATE_KEY', `A record with this ${field} already exists`);
  }

  // JWT errors
  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    return sendError(res, 401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  // CORS origin rejection
  if (err?.message?.includes('not allowed by CORS')) {
    return sendError(res, 403, 'CORS_FORBIDDEN', err.message);
  }

  if (env.NODE_ENV !== 'production') {
    console.error('Unhandled error:', err);
  }

  return sendError(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    env.NODE_ENV === 'production'
      ? 'An unexpected error occurred'
      : err?.message || 'Internal error'
  );
}
