import { Router } from 'express';
import { z } from 'zod';
import {
  createInventoryItem,
  listInventory,
  updateInventoryItem,
} from '../../controllers/inventory.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const inventorySchema = z.object({
  supplierId: z.string().min(1),
  zoneId: z.string().optional(),
  name: z.string().trim().min(2),
  category: z.enum(['water', 'food', 'medicine', 'shelter', 'power', 'rescue']),
  quantity: z.number().nonnegative(),
  unit: z.string().trim().min(1),
  unitCostInr: z.number().nonnegative().optional().default(0),
  expiryDate: z.string().datetime().optional().nullable(),
  coldChain: z.boolean().optional().default(false),
  minTempC: z.number().optional().nullable(),
  maxTempC: z.number().optional().nullable(),
  currentTempC: z.number().optional().nullable(),
  location: z.object({
    type: z.literal('Point').default('Point'),
    coordinates: z.array(z.number()).length(2),
  }),
});

router.get('/', authenticate, listInventory);
router.post('/', authenticate, authorize('admin', 'coordinator', 'supplier'), validate({ body: inventorySchema }), createInventoryItem);
router.patch('/:id', authenticate, authorize('admin', 'coordinator', 'supplier'), validate({ body: inventorySchema.partial() }), updateInventoryItem);

export default router;
