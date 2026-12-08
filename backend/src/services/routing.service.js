import { logger } from '../config/logger.js';
import { haversineKm, minDistanceToLineKm } from '../utils/geo.js';

const routeCache = new Map();
const ROUTE_TTL_MS = 15 * 60 * 1000;

/**
 * Scores a route against active hazards (0 = safe, 100 = extreme hazard risk).
 * @param {Array<[number, number]>} coordinates
 * @param {Array<object>} hazards
 */
export function scoreRouteRisk(coordinates, hazards = []) {
  if (!coordinates?.length || !hazards?.length) return 0;

  let risk = 0;
  const severityWeight = { low: 10, moderate: 25, high: 45, critical: 75 };

  for (const hazard of hazards) {
    if (hazard.active === false) continue;
    const coords = hazard.geometry?.coordinates;
    if (!coords) continue;

    const point =
      hazard.geometry?.type === 'Polygon' ? coords[0]?.[0] : coords;
    if (!Array.isArray(point) || point.length < 2) continue;

    const distKm = minDistanceToLineKm(point, coordinates);
    if (distKm < 1.5) {
      risk += severityWeight[hazard.severity] || 20;
    } else if (distKm < 3.0) {
      risk += Math.round((severityWeight[hazard.severity] || 20) * 0.4);
    }
  }

  return Math.min(100, risk);
}

/**
 * Computes a straight-line fallback route with midpoint offset if OSRM is unreachable.
 */
export function buildStraightLineRoute(origin, destination) {
  const distKm = haversineKm(origin, destination);
  const mid = [(origin[0] + destination[0]) / 2, (origin[1] + destination[1]) / 2];
  return {
    coordinates: [origin, mid, destination],
    distanceKm: Math.round(distKm * 10) / 10,
    etaMinutes: Math.max(5, Math.round((distKm / 30) * 60)),
    source: 'fallback',
  };
}

/**
 * Queries OSRM public routing API with timeout, 1 retry, TTL cache, and straight-line fallback.
 */
export async function computeSafeRoute(origin, destination, hazards = []) {
  const key = `${origin[0].toFixed(3)},${origin[1].toFixed(3)}->${destination[0].toFixed(3)},${destination[1].toFixed(3)}`;
  let baseRoute = null;

  const cached = routeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    baseRoute = cached.data;
  } else {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${origin[0]},${origin[1]};${destination[0]},${destination[1]}?overview=full&geometries=geojson&alternatives=true`;

    for (let attempt = 0; attempt < 2 && !baseRoute; attempt++) {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
        const json = await res.json();
        const routes = json.routes || [];
        if (routes.length > 0) {
          const candidates = routes.map((r) => {
            const coords = r.geometry.coordinates;
            const riskScore = scoreRouteRisk(coords, hazards);
            return {
              coordinates: coords,
              distanceKm: Math.round((r.distance / 1000) * 10) / 10,
              etaMinutes: Math.max(5, Math.round(r.duration / 60)),
              riskScore,
              source: 'osrm',
            };
          });
          candidates.sort((a, b) => a.riskScore - b.riskScore || a.etaMinutes - b.etaMinutes);
          baseRoute = candidates[0];
          routeCache.set(key, { data: baseRoute, expiresAt: Date.now() + ROUTE_TTL_MS });
        }
      } catch (err) {
        if (attempt === 1) {
          logger.warn('OSRM unavailable, using straight-line fallback', { error: err.message });
        }
      }
    }
  }

  if (!baseRoute) {
    baseRoute = buildStraightLineRoute(origin, destination);
  }

  return {
    ...baseRoute,
    riskScore: scoreRouteRisk(baseRoute.coordinates, hazards),
  };
}
