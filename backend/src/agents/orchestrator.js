import cron from 'node-cron';
import { logger } from '../config/logger.js';
import {
  Delivery,
  HazardEvent,
  NeedRequest,
  Order,
  Supplier,
  Vehicle,
  Zone,
} from '../models/index.js';
import { generateSituationSummary } from '../services/gemini.service.js';
import { computeSafeRoute } from '../services/routing.service.js';
import { broadcastEvent, logAgentDecision } from './eventBus.js';
import { runFleetTracker } from './fleetTracker.js';
import { runInventoryScout } from './inventoryScout.js';
import { runProcurementAgent } from './procurementAgent.js';
import { runRoutePlanner } from './routePlanner.js';
import { runTriageAgent } from './triageAgent.js';
import { runWeatherSentinel } from './weatherSentinel.js';

let scheduledTask = null;
let latestSummary = {
  summary: 'Swarm initialized and monitoring regional relief operations.',
  provider: 'fallback',
  model: 'rule-based',
  updatedAt: new Date().toISOString(),
};

export function getLatestSummary() {
  return latestSummary;
}

/**
 * Assigns available vehicles to approved orders and computes safe delivery routes.
 */
async function dispatchApprovedOrders() {
  const [approvedOrders, hazards] = await Promise.all([
    Order.find({ status: 'approved' }).limit(5),
    HazardEvent.find({ active: true }).lean(),
  ]);

  let dispatched = 0;

  for (const order of approvedOrders) {
    const existingDelivery = await Delivery.findOne({ orderId: order._id });
    if (existingDelivery) continue;

    const vehicle = await Vehicle.findOne({ status: 'available' });
    if (!vehicle) continue;

    const [supplier, need] = await Promise.all([
      Supplier.findById(order.supplierId).lean(),
      order.needRequestId ? NeedRequest.findById(order.needRequestId).lean() : null,
    ]);

    const origin = supplier?.location?.coordinates || vehicle.currentLocation.coordinates;
    const destination = need?.location?.coordinates || [78.4867, 17.3713];
    const safeRoute = await computeSafeRoute(origin, destination, hazards);

    const delivery = await Delivery.create({
      orderId: order._id,
      vehicleId: vehicle._id,
      driverId: vehicle.driverId,
      origin: { type: 'Point', coordinates: origin },
      destination: { type: 'Point', coordinates: destination },
      route: { type: 'LineString', coordinates: safeRoute.coordinates },
      routeRiskScore: safeRoute.riskScore,
      etaMinutes: safeRoute.etaMinutes,
      status: 'in_transit',
    });

    vehicle.status = 'en_route';
    vehicle.assignedDeliveryId = delivery._id;
    await vehicle.save();

    order.status = 'dispatched';
    await order.save();
    dispatched += 1;

    await logAgentDecision({
      agent: 'Orchestrator',
      action: 'DISPATCH_VEHICLE',
      reasoning: `Assigned ${vehicle.code} (${vehicle.type}) to order ${order._id} via ${safeRoute.source} route (risk ${safeRoute.riskScore}, ETA ${safeRoute.etaMinutes}m).`,
      metadata: { orderId: order._id, vehicleCode: vehicle.code, deliveryId: delivery._id },
    });
  }

  return { dispatched };
}

/**
 * Executes one full multi-agent swarm coordination cycle.
 */
export async function runSwarmCycle() {
  await runWeatherSentinel();
  await runTriageAgent();
  await runInventoryScout();
  await runProcurementAgent();
  const dispatchResult = await dispatchApprovedOrders();
  await runRoutePlanner();
  await runFleetTracker();

  const [criticalZones, activeHazards, pendingNeeds, pendingApprovals, activeDeliveries] =
    await Promise.all([
      Zone.countDocuments({ riskLevel: { $in: ['high', 'critical'] } }),
      HazardEvent.countDocuments({ active: true }),
      NeedRequest.countDocuments({ status: { $in: ['pending', 'triaged'] } }),
      Order.countDocuments({ status: 'pending_approval' }),
      Delivery.countDocuments({ status: { $in: ['assigned', 'in_transit', 'rerouted'] } }),
    ]);

  const snapshot = {
    criticalZones,
    activeHazards,
    pendingNeeds,
    pendingApprovals,
    activeDeliveries,
  };

  const aiSummary = await generateSituationSummary(snapshot);
  latestSummary = { ...aiSummary, snapshot, updatedAt: new Date().toISOString() };
  broadcastEvent('swarm:summary', latestSummary);

  return { ...snapshot, dispatched: dispatchResult.dispatched, summary: latestSummary };
}

export function startAgentScheduler() {
  if (scheduledTask) return scheduledTask;
  scheduledTask = cron.schedule('*/30 * * * * *', async () => {
    try {
      await runSwarmCycle();
    } catch (err) {
      logger.error('Swarm cycle error', { error: err.message });
    }
  });
  logger.info('Agent swarm scheduler started (30s interval)');
  return scheduledTask;
}

export function stopAgentScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
