import { Router } from 'express';
import agentsRoutes from './agents.routes.js';
import analyticsRoutes from './analytics.routes.js';
import authRoutes from './auth.routes.js';
import deliveriesRoutes from './deliveries.routes.js';
import hazardsRoutes from './hazards.routes.js';
import healthRoutes from './health.routes.js';
import inventoryRoutes from './inventory.routes.js';
import needsRoutes from './needs.routes.js';
import notificationsRoutes from './notifications.routes.js';
import ordersRoutes from './orders.routes.js';
import simulatorRoutes from './simulator.routes.js';
import suppliersRoutes from './suppliers.routes.js';
import vehiclesRoutes from './vehicles.routes.js';
import zonesRoutes from './zones.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/zones', zonesRoutes);
router.use('/hazards', hazardsRoutes);
router.use('/suppliers', suppliersRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/vehicles', vehiclesRoutes);
router.use('/needs', needsRoutes);
router.use('/orders', ordersRoutes);
router.use('/deliveries', deliveriesRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/agents', agentsRoutes);
router.use('/simulator', simulatorRoutes);
router.use('/analytics', analyticsRoutes);

export default router;
