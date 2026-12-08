import { Delivery, Vehicle } from '../models/index.js';
import { broadcastEvent, logAgentDecision } from './eventBus.js';

/**
 * Fleet Tracker: advances en_route vehicles along delivery routes and flags stuck/idle units.
 */
export async function runFleetTracker() {
  const vehicles = await Vehicle.find();
  let moved = 0;
  let flagged = 0;

  for (const vehicle of vehicles) {
    if (vehicle.status === 'en_route') {
      const delivery = await Delivery.findOne({
        vehicleId: vehicle._id,
        status: { $in: ['assigned', 'in_transit', 'rerouted'] },
      });

      const coords = delivery?.route?.coordinates || [];
      if (coords.length >= 2) {
        const current = vehicle.currentLocation.coordinates;
        const target = coords[coords.length - 1];
        const nextLng = current[0] + (target[0] - current[0]) * 0.25;
        const nextLat = current[1] + (target[1] - current[1]) * 0.25;

        vehicle.currentLocation = { type: 'Point', coordinates: [nextLng, nextLat] };
        vehicle.speedKmh = 34;
        vehicle.lastPingAt = new Date();
        await vehicle.save();

        broadcastEvent('vehicle:moved', {
          vehicleId: vehicle._id,
          code: vehicle.code,
          coordinates: [nextLng, nextLat],
          status: vehicle.status,
        });
        moved += 1;
      }
    } else if (vehicle.status === 'stuck' || vehicle.status === 'off_route') {
      flagged += 1;
    }
  }

  if (moved > 0 || flagged > 0) {
    await logAgentDecision({
      agent: 'FleetTracker',
      action: 'FLEET_TELEMETRY_SYNC',
      reasoning: `Updated ${moved} en-route vehicle(s); flagged ${flagged} stuck/off-route unit(s).`,
      metadata: { moved, flagged },
    });
  }

  return { moved, flagged };
}
