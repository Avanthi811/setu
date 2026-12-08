import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function getCsrfCookieOptions() {
  return {
    httpOnly: false,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

/**
 * Issues a CSRF double-submit token in the setu_csrf cookie.
 */
export function issueCsrfToken(_req, res) {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie('setu_csrf', token, getCsrfCookieOptions());
  res.status(200).json({ csrfToken: token });
}

/**
 * Verifies double-submit CSRF token on state-changing requests that carry auth cookies.
 */
export function verifyCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const hasAuthCookie = Boolean(req.cookies?.setu_refresh || req.cookies?.setu_access);
  if (!hasAuthCookie) {
    return next();
  }

  const cookieToken = req.cookies?.setu_csrf;
  const headerToken = req.get('x-csrf-token');

  if (!cookieToken || !headerToken || cookieToken.length !== headerToken.length) {
    return next(new AppError('Invalid or missing CSRF token', 403, 'CSRF_INVALID'));
  }

  const valid = crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken));
  if (!valid) {
    return next(new AppError('Invalid or missing CSRF token', 403, 'CSRF_INVALID'));
  }

  return next();
}
