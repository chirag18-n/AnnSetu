// Default city coordinates [lng, lat] for Indian hubs when explicit GPS coordinates aren't provided.
const CITY_CENTROIDS = {
  delhi: [77.209, 28.6139],
  'new delhi': [77.209, 28.6139],
  mumbai: [72.8777, 19.076],
  bengaluru: [77.5946, 12.9716],
  bangalore: [77.5946, 12.9716],
  jaipur: [75.7873, 26.9124],
  pune: [73.8567, 18.5204],
  hyderabad: [78.4867, 17.385],
  chennai: [80.2707, 13.0827],
  kolkata: [88.3639, 22.5726],
  ahmedabad: [72.5714, 23.0225],
  lucknow: [80.9462, 26.8467],
  chandigarh: [76.7794, 30.7333],
  indore: [75.8577, 22.7196],
  bhopal: [77.4126, 23.2599],
};

/**
 * Resolves [lng, lat] from explicit inputs or falls back to a deterministic jittered city centroid.
 */
export function resolveCoordinates({ lat, lng, city, address } = {}) {
  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  if (
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180 &&
    !(parsedLat === 0 && parsedLng === 0)
  ) {
    return [parsedLng, parsedLat];
  }

  const normalizedCity = (city || '').trim().toLowerCase();
  const base = CITY_CENTROIDS[normalizedCity] || CITY_CENTROIDS.delhi;

  // Deterministic tiny offset from address text so markers in the same city don't overlap identically
  const seed = `${address || ''}-${city || ''}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 10000;
  }
  const offsetLng = ((hash % 100) - 50) * 0.0007;
  const offsetLat = ((Math.floor(hash / 100) % 100) - 50) * 0.0007;
  return [Number((base[0] + offsetLng).toFixed(5)), Number((base[1] + offsetLat).toFixed(5))];
}

/**
 * Haversine distance in kilometers between two [lng, lat] GeoJSON points.
 */
export function haversineDistanceKm(coordsA, coordsB) {
  if (!Array.isArray(coordsA) || !Array.isArray(coordsB)) return null;
  const [lng1, lat1] = coordsA.map(Number);
  const [lng2, lat2] = coordsB.map(Number);
  if (![lng1, lat1, lng2, lat2].every(Number.isFinite)) return null;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}
