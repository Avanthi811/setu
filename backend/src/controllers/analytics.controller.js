import { NeedRequest, Order, Zone } from '../models/index.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getEquityMetrics(_req, res, next) {
  try {
    const [zones, needs, orders] = await Promise.all([
      Zone.find().lean(),
      NeedRequest.find().lean(),
      Order.find().lean(),
    ]);

    const rows = zones.map((zone) => {
      const zoneNeeds = needs.filter((n) => String(n.zoneId) === String(zone._id));
      const zoneOrders = orders.filter((o) => String(o.zoneId) === String(zone._id));
      const peopleNeeding = zoneNeeds.reduce((s, n) => s + (n.peopleCount || 0), 0);
      const fulfilledCount = zoneNeeds.filter(
        (n) => n.status === 'assigned' || n.status === 'fulfilled'
      ).length;
      const coveragePct = zoneNeeds.length
        ? Math.round((fulfilledCount / zoneNeeds.length) * 100)
        : 100;

      return {
        zoneId: zone._id,
        name: zone.name,
        code: zone.code,
        riskLevel: zone.riskLevel,
        population: zone.population,
        needsCount: zoneNeeds.length,
        ordersCount: zoneOrders.length,
        peopleNeeding,
        coveragePct,
      };
    });

    return sendSuccess(res, { zones: rows });
  } catch (err) {
    return next(err);
  }
}

export async function getPrepositioningSuggestions(_req, res, next) {
  try {
    const highRiskZones = await Zone.find({ riskLevel: { $in: ['high', 'critical'] } }).lean();
    const suggestions = highRiskZones.map((zone) => ({
      zoneId: zone._id,
      zoneName: zone.name,
      riskLevel: zone.riskLevel,
      floodDepthCm: zone.floodDepthCm,
      recommendedAction:
        zone.riskLevel === 'critical'
          ? 'Pre-position inflatable boats, 20L water cans, and insulin cold-packs before access roads submerge.'
          : 'Stage backup generators and ready-to-eat meal kits at nearest elevated depot.',
    }));

    return sendSuccess(res, { suggestions });
  } catch (err) {
    return next(err);
  }
}
