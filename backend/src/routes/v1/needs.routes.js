import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env.js';
import {
  createNeed,
  listNeeds,
  submitPublicSos,
  updateNeed,
} from '../../controllers/need.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const sosLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 100 : 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

const needItemSchema = z.object({
  category: z.enum(['water', 'food', 'medicine', 'shelter', 'power', 'rescue']),
  name: z.string().trim().min(1),
  quantity: z.number().int().positive(),
  unit: z.string().trim().optional().default('units'),
});

const needSchema = z.object({
  zoneId: z.string().optional(),
  requesterName: z.string().trim().min(2).max(120),
  contactPhone: z.string().trim().max(30).optional().default(''),
  location: z.object({
    type: z.literal('Point').default('Point'),
    coordinates: z.array(z.number()).length(2),
  }),
  items: z.array(needItemSchema).min(1),
  peopleCount: z.number().int().positive(),
  vulnerabilities: z
    .object({
      childrenCount: z.number().int().nonnegative().optional().default(0),
      elderlyCount: z.number().int().nonnegative().optional().default(0),
      medicalUrgent: z.boolean().optional().default(false),
      isolated: z.boolean().optional().default(false),
    })
    .optional(),
  notes: z.string().max(500).optional().default(''),
});

const sosSchema = needSchema.extend({
  website: z.string().optional().default(''),
});

router.get('/', authenticate, listNeeds);
router.post('/sos', sosLimiter, validate({ body: sosSchema }), submitPublicSos);
router.post('/', authenticate, authorize('admin', 'coordinator', 'citizen'), validate({ body: needSchema }), createNeed);
router.patch('/:id', authenticate, authorize('admin', 'coordinator'), validate({ body: needSchema.partial() }), updateNeed);

export default router;
