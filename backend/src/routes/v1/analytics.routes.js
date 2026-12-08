import { Router } from 'express';
import {
  getEquityMetrics,
  getPrepositioningSuggestions,
} from '../../controllers/analytics.controller.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();

router.get('/equity', authenticate, getEquityMetrics);
router.get('/preposition', authenticate, getPrepositioningSuggestions);

export default router;
