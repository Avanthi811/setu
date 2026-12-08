import { Router } from 'express';
import {
  getSummary,
  listAgentLogs,
  triggerCycle,
  verifyChain,
} from '../../controllers/agent.controller.js';
import { authenticate, authorize } from '../../middleware/auth.js';

const router = Router();

router.get('/logs', authenticate, listAgentLogs);
router.get('/verify-chain', authenticate, verifyChain);
router.get('/summary', authenticate, getSummary);
router.post('/run-cycle', authenticate, authorize('admin', 'coordinator'), triggerCycle);

export default router;
