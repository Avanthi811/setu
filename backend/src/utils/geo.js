const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Computes Haversine distance in kilometers between two [lng, lat] coordinates.
 * @param {[number, number]} coordA
 * @param {[number, number]} coordB
 */
export function haversineKm(coordA, coordB) {
  const [lng1, lat1] = coordA;
  const [lng2, lat2] = coordB;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Returns the minimum distance in km from a point to a LineString's vertices.
 * @param {[number, number]} point
 * @param {Array<[number, number]>} lineCoords
 */
export function minDistanceToLineKm(point, lineCoords = []) {
  if (!lineCoords.length) return Infinity;
  let minDist = Infinity;
  for (const coord of lineCoords) {
    const d = haversineKm(point, coord);
    if (d < minDist) minDist = d;
  }
  return minDist;
}
