import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env.js';
import {
  login,
  logout,
  me,
  refresh,
  register,
  setup2FA,
  verify2FA,
} from '../../controllers/auth.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { issueCsrfToken } from '../../middleware/csrf.js';
import { validate } from '../../middleware/validate.js';
import { isStrongPassword } from '../../services/auth.service.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 200 : 25,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z
    .string()
    .refine(
      isStrongPassword,
      'Password must be at least 8 characters and include uppercase, lowercase, digit, and special character'
    ),
  role: z.enum(['citizen', 'supplier', 'driver']).optional().default('citizen'),
  phone: z.string().trim().max(30).optional().default(''),
  preferredLocale: z.enum(['en', 'te', 'hi']).optional().default('en'),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
  totpCode: z.string().trim().optional(),
});

const totpVerifySchema = z.object({
  totpCode: z.string().trim().min(6).max(8),
});

router.get('/csrf', issueCsrfToken);
router.post('/register', authLimiter, validate({ body: registerSchema }), register);
router.post('/login', authLimiter, validate({ body: loginSchema }), login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticate, me);
router.post('/2fa/setup', authenticate, authorize('admin', 'coordinator'), setup2FA);
router.post(
  '/2fa/verify',
  authenticate,
  authorize('admin', 'coordinator'),
  validate({ body: totpVerifySchema }),
  verify2FA
);

export default router;
