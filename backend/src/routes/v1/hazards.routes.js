import { Router } from 'express';
import { z } from 'zod';
import { createHazard, listHazards, updateHazard } from '../../controllers/hazard.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const createHazardSchema = z.object({
  zoneId: z.string().optional(),
  type: z.enum(['flood', 'bridge_closure', 'landslide', 'power_outage', 'cyclone']),
  severity: z.enum(['low', 'moderate', 'high', 'critical']),
  title: z.string().trim().min(2),
  description: z.string().optional().default(''),
  geometry: z.object({
    type: z.enum(['Point', 'Polygon']).default('Point'),
    coordinates: z.any(),
  }),
  source: z.enum(['open-meteo', 'simulator', 'manual']).optional().default('manual'),
  active: z.boolean().optional().default(true),
  metrics: z
    .object({
      rainfallMm: z.number().optional(),
      windKmh: z.number().optional(),
      waterLevelCm: z.number().optional(),
    })
    .optional(),
});

router.get('/', listHazards);
router.post('/', authenticate, authorize('admin', 'coordinator'), validate({ body: createHazardSchema }), createHazard);
router.patch('/:id', authenticate, authorize('admin', 'coordinator'), validate({ body: createHazardSchema.partial() }), updateHazard);

export default router;
