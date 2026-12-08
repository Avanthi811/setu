import { Router } from 'express';
import { z } from 'zod';
import { createVehicle, listVehicles, updateVehicle } from '../../controllers/vehicle.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const vehicleSchema = z.object({
  code: z.string().trim().min(2),
  type: z.enum(['truck', 'boat', 'drone']),
  capacityKg: z.number().positive(),
  status: z.enum(['available', 'en_route', 'idle', 'stuck', 'off_route', 'maintenance']).optional(),
  currentLocation: z.object({
    type: z.literal('Point').default('Point'),
    coordinates: z.array(z.number()).length(2),
  }),
  heading: z.number().optional().default(0),
  speedKmh: z.number().nonnegative().optional().default(0),
  driverId: z.string().optional().nullable(),
});

router.get('/', authenticate, listVehicles);
router.post('/', authenticate, authorize('admin', 'coordinator'), validate({ body: vehicleSchema }), createVehicle);
router.patch('/:id', authenticate, authorize('admin', 'coordinator', 'driver'), validate({ body: vehicleSchema.partial() }), updateVehicle);

export default router;
