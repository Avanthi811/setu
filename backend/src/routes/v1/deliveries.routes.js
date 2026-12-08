import { Router } from 'express';
import { z } from 'zod';
import {
  createDelivery,
  listDeliveries,
  submitProofOfDelivery,
  updateDeliveryStatus,
} from '../../controllers/delivery.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const createDeliverySchema = z.object({
  orderId: z.string().min(1),
  vehicleId: z.string().optional(),
  driverId: z.string().optional(),
  origin: z.object({ type: z.literal('Point').default('Point'), coordinates: z.array(z.number()).length(2) }),
  destination: z.object({ type: z.literal('Point').default('Point'), coordinates: z.array(z.number()).length(2) }),
  route: z
    .object({
      type: z.literal('LineString').default('LineString'),
      coordinates: z.array(z.array(z.number()).length(2)).default([]),
    })
    .optional(),
  etaMinutes: z.number().nonnegative().optional().default(0),
});

const statusSchema = z.object({
  status: z.enum(['pending', 'assigned', 'in_transit', 'rerouted', 'delivered', 'failed']),
});

const podSchema = z.object({
  qrCode: z.string().optional().default(''),
  photoDataUrl: z.string().optional().default(''),
  recipientName: z.string().trim().min(2),
  deliveredAt: z.string().datetime().optional(),
  syncedFromOffline: z.boolean().optional().default(false),
});

router.get('/', authenticate, listDeliveries);
router.post('/', authenticate, authorize('admin', 'coordinator'), validate({ body: createDeliverySchema }), createDelivery);
router.patch('/:id/status', authenticate, authorize('admin', 'coordinator', 'driver'), validate({ body: statusSchema }), updateDeliveryStatus);
router.post('/:id/pod', authenticate, authorize('admin', 'coordinator', 'driver'), validate({ body: podSchema }), submitProofOfDelivery);

export default router;
