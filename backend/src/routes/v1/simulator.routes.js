import { Router } from 'express';
import { z } from 'zod';
import { runScenario } from '../../controllers/simulator.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const router = Router();

const scenarioSchema = z.object({
  scenario: z.enum(['flood_rise', 'bridge_closure', 'supplier_offline', 'reset']),
  zoneCode: z.string().optional(),
  coordinates: z.array(z.number()).length(2).optional(),
});

router.post(
  '/scenario',
  authenticate,
  authorize('admin', 'coordinator'),
  validate({ body: scenarioSchema }),
  runScenario
);

export default router;
