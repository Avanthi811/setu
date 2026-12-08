import { Router } from 'express';
import authRoutes from './auth.routes.js';
import deliveriesRoutes from './deliveries.routes.js';
import hazardsRoutes from './hazards.routes.js';
import healthRoutes from './health.routes.js';
import inventoryRoutes from './inventory.routes.js';
import needsRoutes from './needs.routes.js';
import notificationsRoutes from './notifications.routes.js';
import ordersRoutes from './orders.routes.js';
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

export default router;
