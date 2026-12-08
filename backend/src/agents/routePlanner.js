import { Delivery, HazardEvent } from '../models/index.js';
import { computeSafeRoute, scoreRouteRisk } from '../services/routing.service.js';
import { broadcastEvent, logAgentDecision } from './eventBus.js';

/**
 * Route Planner: scores active delivery routes against hazards and auto-reroutes high-risk paths.
 */
export async function runRoutePlanner() {
  const [hazards, activeDeliveries] = await Promise.all([
    HazardEvent.find({ active: true }).lean(),
    Delivery.find({ status: { $in: ['assigned', 'in_transit'] } }),
  ]);

  let rerouted = 0;

  for (const delivery of activeDeliveries) {
    const currentRisk = scoreRouteRisk(delivery.route?.coordinates || [], hazards);
    if (currentRisk >= 45 || !delivery.route?.coordinates?.length) {
      const safe = await computeSafeRoute(
        delivery.origin.coordinates,
        delivery.destination.coordinates,
        hazards
      );
      delivery.route = { type: 'LineString', coordinates: safe.coordinates };
      delivery.routeRiskScore = safe.riskScore;
      delivery.etaMinutes = safe.etaMinutes;
      if (currentRisk >= 45) {
        delivery.status = 'rerouted';
        rerouted += 1;
      }
      await delivery.save();
    }
  }

  if (rerouted > 0) {
    broadcastEvent('delivery:rerouted', { count: rerouted });
    await logAgentDecision({
      agent: 'RoutePlanner',
      action: 'AUTO_REROUTE',
      reasoning: `Recomputed safe OSRM/fallback routes for ${rerouted} delivery(ies) intersecting active hazards.`,
      metadata: { rerouted },
    });
  }

  return { checked: activeDeliveries.length, rerouted };
}
