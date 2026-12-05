import L from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet';
import { StatusBadge } from './StatusBadge';

function createPinIcon(color, label) {
  return L.divIcon({
    className: 'annsetu-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${color};color:#fff;font-weight:700;font-size:12px;border:3px solid #ffffff;box-shadow:0 4px 10px rgba(0,0,0,0.28);">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}

const ICONS = {
  donation: createPinIcon('#E9A23B', 'F'),
  ngo: createPinIcon('#164B35', 'N'),
  community: createPinIcon('#B45309', 'C'),
};

function toLatLng(geoPoint) {
  if (!geoPoint) return null;
  const coords = Array.isArray(geoPoint) ? geoPoint : geoPoint.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const [lng, lat] = coords.map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return [lat, lng];
}

export function MapExplorer({
  donations = [],
  ngos = [],
  communityAreas = [],
  routes = [],
  height = '440px',
  center = [28.6139, 77.209],
  zoom = 11,
}) {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-forest/15 bg-white shadow-card"
      style={{ height }}
    >
      <MapContainer center={center} zoom={zoom} className="h-full w-full" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {donations.map((d) => {
          const pos = toLatLng(d.pickupLocation?.coordinates);
          if (!pos) return null;
          return (
            <Marker key={`don-${d._id}`} position={pos} icon={ICONS.donation}>
              <Popup>
                <div className="min-w-[200px] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-harvest-dark">
                      Food Surplus
                    </span>
                    <StatusBadge status={d.status} />
                  </div>
                  <p className="text-sm font-bold text-forest">{d.foodName}</p>
                  <p className="text-xs text-stone-600">
                    {d.mealPackets} meal packets • {d.quantity} {d.unit}
                  </p>
                  <p className="text-xs text-stone-500">{d.pickupLocation?.address}</p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {ngos.map((ngo) => {
          const pos = toLatLng(ngo.coordinates);
          if (!pos) return null;
          return (
            <Marker key={`ngo-${ngo._id}`} position={pos} icon={ICONS.ngo}>
              <Popup>
                <div className="min-w-[190px] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-forest">
                      Partner NGO
                    </span>
                    <StatusBadge status={ngo.verificationStatus} />
                  </div>
                  <p className="text-sm font-bold text-forest">{ngo.organizationName}</p>
                  <p className="text-xs text-stone-600">{ngo.address}</p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {communityAreas.map((area) => {
          const pos = toLatLng(area.coordinates);
          if (!pos) return null;
          return (
            <Marker key={`area-${area._id}`} position={pos} icon={ICONS.community}>
              <Popup>
                <div className="min-w-[200px] space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    Community Distribution Zone
                  </span>
                  <p className="text-sm font-bold text-forest">{area.name}</p>
                  <p className="text-xs text-stone-600">
                    ~{area.estimatedBeneficiaries} beneficiaries • {area.priorityLevel} priority
                  </p>
                  <p className="text-xs text-stone-500">{area.address}</p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {routes.map((route, idx) => {
          const from = toLatLng(route.from);
          const to = toLatLng(route.to);
          if (!from || !to) return null;
          return (
            <Polyline
              key={`route-${idx}`}
              positions={[from, to]}
              pathOptions={{
                color: route.routeType === 'community_route' ? '#E9A23B' : '#164B35',
                weight: 3,
                dashArray: '6 6',
              }}
            />
          );
        })}
      </MapContainer>
    </div>
  );
}
