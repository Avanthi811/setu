import { logger } from '../config/logger.js';
import { SecurityAuditLog } from '../models/index.js';

/**
 * Persists a security audit log entry without blocking the request flow on DB failure.
 * @param {object} params
 */
export async function recordSecurityEvent({
  event,
  userId = null,
  email = '',
  req = null,
  success,
  details = {},
}) {
  try {
    const ip = req?.ip || req?.socket?.remoteAddress || '';
    const userAgent = req?.get?.('user-agent') || '';
    await SecurityAuditLog.create({
      event,
      userId,
      email,
      ip,
      userAgent,
      success,
      details,
    });
  } catch (err) {
    logger.warn('Failed to write SecurityAuditLog', { event, error: err.message });
  }
}
