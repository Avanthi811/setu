import { broadcastEvent, logAgentDecision } from '../agents/eventBus.js';
import { runSwarmCycle } from '../agents/orchestrator.js';
import { AppError } from '../middleware/errorHandler.js';
import { HazardEvent, Supplier, Zone } from '../models/index.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function runScenario(req, res, next) {
  try {
    const { scenario, zoneCode, coordinates } = req.body;

    if (scenario === 'flood_rise') {
      const zone = zoneCode ? await Zone.findOne({ code: zoneCode }) : await Zone.findOne();
      if (!zone) return next(new AppError('Zone not found', 404, 'NOT_FOUND'));

      zone.floodDepthCm += 45;
      zone.riskLevel = zone.floodDepthCm >= 90 ? 'critical' : 'high';
      await zone.save();

      await HazardEvent.create({
        zoneId: zone._id,
        type: 'flood',
        severity: zone.riskLevel,
        title: `Simulated Flood Rise in ${zone.name}`,
        description: `Flood depth rose to ${zone.floodDepthCm}cm during what-if simulation.`,
        geometry: { type: 'Point', coordinates: zone.centroid.coordinates },
        source: 'simulator',
        metrics: { waterLevelCm: zone.floodDepthCm, rainfallMm: 120, windKmh: 35 },
      });

      await logAgentDecision({
        agent: 'Simulator',
        action: 'FLOOD_RISE_INJECTED',
        reasoning: `Injected +45cm flood rise in ${zone.name} (total ${zone.floodDepthCm}cm). Triggering swarm re-plan.`,
        metadata: { zoneCode: zone.code, floodDepthCm: zone.floodDepthCm },
      });
    } else if (scenario === 'bridge_closure') {
      const coords = coordinates || [78.4867, 17.375];
      await HazardEvent.create({
        type: 'bridge_closure',
        severity: 'critical',
        title: 'Simulated Bridge Closure',
        description: 'Key arterial bridge closed; active deliveries must reroute.',
        geometry: { type: 'Point', coordinates: coords },
        source: 'simulator',
      });

      await logAgentDecision({
        agent: 'Simulator',
        action: 'BRIDGE_CLOSURE_INJECTED',
        reasoning: `Injected critical bridge closure at [${coords[0]}, ${coords[1]}]. Triggering RoutePlanner.`,
        metadata: { coordinates: coords },
      });
    } else if (scenario === 'supplier_offline') {
      const supplier = await Supplier.findOne({ isOnline: true });
      if (supplier) {
        supplier.isOnline = false;
        await supplier.save();
        await logAgentDecision({
          agent: 'Simulator',
          action: 'SUPPLIER_OFFLINE_INJECTED',
          reasoning: `Took supplier "${supplier.name}" offline; ProcurementAgent will failover to alternate depots.`,
          metadata: { supplierId: supplier._id },
        });
      }
    } else if (scenario === 'reset') {
      await HazardEvent.deleteMany({ source: 'simulator' });
      await Supplier.updateMany({}, { isOnline: true });
      await logAgentDecision({
        agent: 'Simulator',
        action: 'SIMULATION_RESET',
        reasoning: 'Cleared simulated hazards and restored all suppliers online.',
      });
    }

    broadcastEvent('hazard:updated', { scenario });
    const cycleResult = await runSwarmCycle();

    return sendSuccess(res, { scenario, cycleResult });
  } catch (err) {
    return next(err);
  }
}
