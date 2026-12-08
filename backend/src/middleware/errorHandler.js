import { logger } from '../config/logger.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const code = err.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');
  const message =
    statusCode >= 500 && !err.isOperational
      ? 'An unexpected error occurred'
      : err.message || 'An unexpected error occurred';

  if (statusCode >= 500) {
    logger.error('Unhandled request error', { error: err.message, code, statusCode });
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
    },
  });
}
