import { Router } from 'express';
import { z } from 'zod';
import { createSupplier, listSuppliers, updateSupplier } from '../../controllers/supplier.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const supplierSchema = z.object({
  name: z.string().trim().min(2),
  userId: z.string().optional(),
  contactPhone: z.string().optional().default(''),
  contactEmail: z.string().email().optional().or(z.literal('')).default(''),
  address: z.string().optional().default(''),
  location: z.object({
    type: z.literal('Point').default('Point'),
    coordinates: z.array(z.number()).length(2),
  }),
  isOnline: z.boolean().optional().default(true),
  categories: z.array(z.string()).optional().default([]),
});

router.get('/', authenticate, listSuppliers);
router.post('/', authenticate, authorize('admin', 'coordinator', 'supplier'), validate({ body: supplierSchema }), createSupplier);
router.patch('/:id', authenticate, authorize('admin', 'coordinator', 'supplier'), validate({ body: supplierSchema.partial() }), updateSupplier);

export default router;
