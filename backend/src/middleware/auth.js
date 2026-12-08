import { User } from '../models/index.js';
import { recordSecurityEvent } from '../services/audit.service.js';
import { verifyAccessToken } from '../services/auth.service.js';
import { AppError } from './errorHandler.js';

/**
 * Authenticates requests using Bearer token or httpOnly access cookie.
 */
export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.get('authorization');
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = bearerToken || req.cookies?.setu_access;

    if (!token) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(new AppError('Invalid or expired access token', 401, 'INVALID_TOKEN'));
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      return next(new AppError('Account is inactive or not found', 401, 'UNAUTHORIZED'));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Enforces RBAC role membership on authenticated routes.
 * @param {...string} allowedRoles
 */
export function authorize(...allowedRoles) {
  return async (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      await recordSecurityEvent({
        event: 'ACCESS_DENIED',
        userId: req.user._id,
        email: req.user.email,
        req,
        success: false,
        details: { requiredRoles: allowedRoles, actualRole: req.user.role, path: req.originalUrl },
      });
      return next(new AppError('Insufficient permissions', 403, 'FORBIDDEN'));
    }

    return next();
  };
}
