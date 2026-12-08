import { Router } from 'express';
import { z } from 'zod';
import { createZone, getZone, listZones, updateZone } from '../../controllers/zone.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const createZoneSchema = z.object({
  name: z.string().trim().min(2),
  code: z.string().trim().min(2),
  district: z.string().trim().optional().default('Hyderabad'),
  geometry: z.object({
    type: z.literal('Polygon'),
    coordinates: z.array(z.array(z.array(z.number()).length(2))).min(1),
  }),
  centroid: z.object({
    type: z.literal('Point'),
    coordinates: z.array(z.number()).length(2),
  }),
  population: z.number().int().nonnegative().optional().default(10000),
  riskLevel: z.enum(['low', 'moderate', 'high', 'critical']).optional().default('low'),
  floodDepthCm: z.number().nonnegative().optional().default(0),
});

const updateZoneSchema = createZoneSchema.partial();

router.get('/', listZones);
router.get('/:id', getZone);
router.post('/', authenticate, authorize('admin', 'coordinator'), validate({ body: createZoneSchema }), createZone);
router.patch('/:id', authenticate, authorize('admin', 'coordinator'), validate({ body: updateZoneSchema }), updateZone);

export default router;
