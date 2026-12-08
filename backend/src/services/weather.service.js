import { logger } from '../config/logger.js';

const weatherCache = new Map();
const WEATHER_TTL_MS = 10 * 60 * 1000;

/**
 * Fetches current weather and short-term rain forecast from Open-Meteo with TTL cache.
 * Falls back gracefully when offline or rate-limited.
 * @param {number} lat
 * @param {number} lng
 */
export async function fetchZoneWeather(lat, lng) {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = weatherCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    `&current=precipitation,rain,wind_speed_10m&hourly=precipitation_probability,rain&forecast_days=1`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const json = await res.json();

    const current = json.current || {};
    const hourlyRain = json.hourly?.rain || [];
    const next6hRainMm = hourlyRain.slice(0, 6).reduce((s, v) => s + (Number(v) || 0), 0);

    const data = {
      rainfallMm: Number(current.rain ?? current.precipitation ?? 0),
      windKmh: Number(current.wind_speed_10m ?? 0),
      forecast6hRainMm: Math.round(next6hRainMm * 10) / 10,
      source: 'open-meteo',
    };
    weatherCache.set(key, { data, expiresAt: Date.now() + WEATHER_TTL_MS });
    return data;
  } catch (err) {
    logger.warn('Open-Meteo unavailable, using fallback weather', { error: err.message });
    return {
      rainfallMm: 12,
      windKmh: 18,
      forecast6hRainMm: 28,
      source: 'fallback',
    };
  }
}
