import 'leaflet/dist/leaflet.css';
import { CircleMarker, MapContainer, Polygon, Polyline, Popup, TileLayer } from 'react-leaflet';

const RISK_COLORS = {
  critical: '#ef4444',
  high: '#f59e0b',
  moderate: '#22d3ee',
  low: '#10b981',
};

function toLatLng([lng, lat]) {
  return [lat, lng];
}

export function CommandMap({
  zones = [],
  hazards = [],
  vehicles = [],
  suppliers = [],
  deliveries = [],
}) {
  return (
    <div className="h-[420px] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0b1430]">
      <MapContainer
        center={[17.385, 78.4867]}
        zoom={11}
        className="h-full w-full"
        aria-label="Hyderabad emergency operations map"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {zones.map((zone) => {
          const ring = zone.geometry?.coordinates?.[0];
          if (!ring?.length) return null;
          const color = RISK_COLORS[zone.riskLevel] || '#22d3ee';
          return (
            <Polygon
              key={zone._id}
              positions={ring.map(toLatLng)}
              pathOptions={{ color, fillColor: color, fillOpacity: 0.14, weight: 1.5 }}
            >
              <Popup>
                <strong>{zone.name}</strong> ({zone.riskLevel}) — Flood: {zone.floodDepthCm} cm
              </Popup>
            </Polygon>
          );
        })}

        {hazards.map((hazard) => {
          const coords = hazard.geometry?.coordinates;
          if (!Array.isArray(coords) || typeof coords[0] !== 'number') return null;
          return (
            <CircleMarker
              key={hazard._id}
              center={toLatLng(coords)}
              radius={9}
              pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.7 }}
            >
              <Popup>
                <strong>{hazard.title}</strong> ({hazard.severity})
              </Popup>
            </CircleMarker>
          );
        })}

        {suppliers.map((sup) => {
          const coords = sup.location?.coordinates;
          if (!coords) return null;
          return (
            <CircleMarker
              key={sup._id}
              center={toLatLng(coords)}
              radius={6}
              pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.85 }}
            >
              <Popup>
                <strong>{sup.name}</strong> ({sup.isOnline ? 'Online' : 'Offline'})
              </Popup>
            </CircleMarker>
          );
        })}

        {vehicles.map((veh) => {
          const coords = veh.currentLocation?.coordinates;
          if (!coords) return null;
          return (
            <CircleMarker
              key={veh._id}
              center={toLatLng(coords)}
              radius={6}
              pathOptions={{ color: '#22d3ee', fillColor: '#22d3ee', fillOpacity: 0.9 }}
            >
              <Popup>
                <strong>{veh.code}</strong> ({veh.type} — {veh.status})
              </Popup>
            </CircleMarker>
          );
        })}

        {deliveries.map((del) => {
          const coords = del.route?.coordinates;
          if (!coords?.length) return null;
          return (
            <Polyline
              key={del._id}
              positions={coords.map(toLatLng)}
              pathOptions={{ color: del.status === 'rerouted' ? '#f59e0b' : '#22d3ee', weight: 3 }}
            />
          );
        })}
      </MapContainer>
    </div>
  );
}
