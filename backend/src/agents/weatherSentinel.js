import { HazardEvent, Zone } from '../models/index.js';
import { fetchZoneWeather } from '../services/weather.service.js';
import { broadcastEvent, logAgentDecision } from './eventBus.js';

/**
 * Weather Sentinel: polls Open-Meteo per zone and updates Zone risk & HazardEvents.
 */
export async function runWeatherSentinel() {
  const zones = await Zone.find().limit(10);
  let hazardsUpdated = 0;

  for (const zone of zones) {
    const [lng, lat] = zone.centroid.coordinates;
    const weather = await fetchZoneWeather(lat, lng);

    if (weather.rainfallMm >= 30 || weather.forecast6hRainMm >= 40) {
      const severity = weather.rainfallMm >= 60 ? 'critical' : 'high';
      await HazardEvent.findOneAndUpdate(
        { zoneId: zone._id, type: 'flood', source: 'open-meteo', active: true },
        {
          zoneId: zone._id,
          type: 'flood',
          severity,
          title: `Heavy Rainfall Alert in ${zone.name}`,
          description: `Open-Meteo reported ${weather.rainfallMm}mm rain (6h forecast ${weather.forecast6hRainMm}mm).`,
          geometry: { type: 'Point', coordinates: [lng, lat] },
          source: 'open-meteo',
          active: true,
          metrics: {
            rainfallMm: weather.rainfallMm,
            windKmh: weather.windKmh,
            waterLevelCm: Math.max(zone.floodDepthCm, Math.round(weather.rainfallMm * 1.2)),
          },
        },
        { upsert: true, new: true }
      );
      hazardsUpdated += 1;
    }
  }

  if (hazardsUpdated > 0) {
    broadcastEvent('hazard:updated', { count: hazardsUpdated });
    await logAgentDecision({
      agent: 'WeatherSentinel',
      action: 'HAZARD_FORECAST_UPDATE',
      reasoning: `Polled Open-Meteo for ${zones.length} zone(s); updated ${hazardsUpdated} flood hazard(s).`,
      metadata: { zonesChecked: zones.length, hazardsUpdated },
    });
  }

  return { zonesChecked: zones.length, hazardsUpdated };
}
