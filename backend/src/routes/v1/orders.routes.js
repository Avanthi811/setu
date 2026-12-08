import { Router } from 'express';
import { z } from 'zod';
import {
  approveOrder,
  createOrder,
  listOrders,
  rejectOrder,
} from '../../controllers/order.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const createOrderSchema = z.object({
  needRequestId: z.string().optional(),
  supplierId: z.string().min(1),
  zoneId: z.string().optional(),
  items: z
    .array(
      z.object({
        inventoryItemId: z.string().optional(),
        name: z.string().min(1),
        category: z.string().min(1),
        quantity: z.number().int().positive(),
        unit: z.string().optional().default('units'),
        unitCostInr: z.number().nonnegative(),
      })
    )
    .min(1),
});

const rejectSchema = z.object({
  reason: z.string().trim().max(300).optional().default('Rejected by coordinator'),
});

router.get('/', authenticate, listOrders);
router.post('/', authenticate, authorize('admin', 'coordinator'), validate({ body: createOrderSchema }), createOrder);
router.post('/:id/approve', authenticate, authorize('admin', 'coordinator'), approveOrder);
router.post('/:id/reject', authenticate, authorize('admin', 'coordinator'), validate({ body: rejectSchema }), rejectOrder);

export default router;
