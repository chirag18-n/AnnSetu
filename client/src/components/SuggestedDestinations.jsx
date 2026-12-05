import { Building2, MapPin, Users, UtensilsCrossed } from 'lucide-react';

function toLatLng(coords) {
  if (!coords) return null;
  if (typeof coords === 'object' && !Array.isArray(coords) && Array.isArray(coords.coordinates)) return toLatLng(coords.coordinates);
  if (Array.isArray(coords) && coords.length >= 2) {
    const [a, b] = coords.map(Number);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    let latLng;
    if (Math.abs(a) > 90 && Math.abs(b) <= 90) latLng = [b, a]; // [lng,lat]
    else if (Math.abs(a) <= 90 && Math.abs(b) > 90) latLng = [a, b]; // [lat,lng]
    else latLng = [b, a]; // ambiguous -> assume GeoJSON [lng,lat]
    const [lat, lng] = latLng;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return latLng;
  }
  if (typeof coords === 'object') {
    const lat = Number(coords.lat ?? coords.latitude);
    const lng = Number(coords.lng ?? coords.lon ?? coords.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  return null;
}

function haversineKm(a, b) {
  if (!a || !b) return null;
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function formatDistance(km) {
  if (!Number.isFinite(km)) return null;
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

function Card({ item, type, fromCoords, selected, onSelect, onApprove, approveLabel }) {
  const name = item.name || item.organizationName || (type === 'ngo' ? 'NGO' : 'Community Area');
  const coords = toLatLng(item.coordinates || item.location?.coordinates);
  const dist = formatDistance(haversineKm(fromCoords, coords));
  const isNgo = type === 'ngo';

  return (
    <div className={`rounded-2xl border p-4 shadow-sm transition ${selected ? 'border-[#E9A23B] bg-[#E9A23B]/10' : 'border-[#164B35]/10 bg-white hover:border-[#164B35]/25'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl ${isNgo ? 'bg-[#164B35]/10 text-[#164B35]' : 'bg-[#E9A23B]/20 text-[#8a5608]'}`}>
            {isNgo ? <Building2 className="h-4 w-4" /> : <Users className="h-4 w-4" />}
          </span>
          <div>
            <p className="text-sm font-bold text-[#164B35]">{name}</p>
            <p className="mt-0.5 text-xs text-stone-600">{item.address || item.locality || 'Location not provided'}</p>
          </div>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${isNgo ? 'bg-[#164B35]/10 text-[#164B35]' : 'bg-[#E9A23B]/20 text-[#8a5608]'}`}>
          {isNgo ? 'NGO' : 'Community'}
        </span>
      </div>

      <div className="mt-3 grid gap-2 text-xs text-stone-600 sm:grid-cols-2">
        {dist && (
          <p className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[#164B35]" /><span><span className="font-semibold text-stone-700">Approx. distance:</span> {dist}</span></p>
        )}
        <p className="inline-flex items-center gap-1.5"><UtensilsCrossed className="h-3.5 w-3.5 text-[#164B35]" /><span><span className="font-semibold text-stone-700">Meal need:</span> {item.mealRequirement || (item.estimatedBeneficiaries ? `Approx. ${item.estimatedBeneficiaries} meals` : 'Not provided')}</span></p>
        {!isNgo && (
          <p className="sm:col-span-2"><span className="font-semibold text-stone-700">Public distribution point:</span> {item.landmark || item.distributionPoint || 'Not provided'}</p>
        )}
        <p className="sm:col-span-2"><span className="font-semibold text-stone-700">Availability:</span> {item.availability || 'Not provided'}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {onSelect && (
          <button
            type="button"
            onClick={() => onSelect({ type, item, coordinates: coords })}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${selected ? 'bg-[#164B35] text-white' : 'border border-[#164B35]/20 bg-white text-[#164B35] hover:bg-[#F5F1E6]'}`}
          >
            {selected ? 'Selected' : 'Select'}
          </button>
        )}
        {onApprove && (
          <button
            type="button"
            onClick={() => onApprove({ type, item, coordinates: coords })}
            className="rounded-xl bg-[#E9A23B] px-3 py-2 text-xs font-semibold text-[#164B35] transition hover:bg-[#f0b45a]"
          >
            {approveLabel}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * SuggestedDestinations - reusable UI for suggesting NGOs/community areas.
 * Does NOT auto-approve or update backend state. Approval is delegated via callback.
 *
 * Props:
 * - ngos, communities/communityAreas: arrays
 * - fromCoordinates: [lng,lat] or [lat,lng] or {lat,lng} (used for distance)
 * - loading, error, className
 * - selectedId: string
 * - onSelect: ({type,item,coordinates}) => void
 * - onApprove: ({type,item,coordinates}) => void (called only on user click)
 * - approveLabel: string
 * - emptyMessage: string
 */
export default function SuggestedDestinations({
  ngos = [],
  communities,
  communityAreas,
  fromCoordinates = null,
  loading = false,
  error = null,
  selectedId = null,
  onSelect,
  onApprove,
  approveLabel = 'Request Coordinator Approval',
  emptyMessage = 'No suggested destinations available yet.',
  className = '',
}) {
  const areas = communities ?? communityAreas ?? [];
  const fromCoords = toLatLng(fromCoordinates);
  const hasItems = (ngos?.length || 0) + (areas?.length || 0) > 0;

  return (
    <section className={`w-full ${className}`}>
      <div className="rounded-2xl border border-[#164B35]/15 bg-white p-4 shadow-[0_10px_30px_-12px_rgba(22,75,53,0.12)] sm:p-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#164B35]/70">Suggested destinations</p>
            <h3 className="mt-1 font-display text-xl font-bold text-[#164B35]">Nearby NGOs & community distribution points</h3>
            <p className="mt-1 text-sm text-stone-600">Select a destination for coordinator review. This does not auto-approve or change backend state.</p>
          </div>
        </div>

        {loading && <div className="mt-4 rounded-xl bg-[#F5F1E6] px-4 py-3 text-sm text-[#164B35]">Loading suggested destinations...</div>}
        {error && !loading && <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{String(error)}</div>}
        {!loading && !error && !hasItems && <div className="mt-4 rounded-xl bg-[#F5F1E6] px-4 py-3 text-sm text-stone-700">{emptyMessage}</div>}

        {!loading && !error && hasItems && (
          <div className="mt-4 grid gap-5 lg:grid-cols-2">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#164B35]">NGOs</h4>
                <span className="rounded-full bg-[#164B35]/10 px-2 py-0.5 text-[10px] font-semibold text-[#164B35]">{ngos.length}</span>
              </div>
              <div className="space-y-3">
                {ngos.length === 0 ? <p className="rounded-xl bg-stone-50 px-3 py-3 text-xs text-stone-600">No NGO suggestions available.</p> : ngos.map((item, idx) => (
                  <Card key={item.id || item._id || `ngo-${idx}`} item={item} type="ngo" fromCoords={fromCoords} selected={selectedId === (item.id || item._id)} onSelect={onSelect} onApprove={onApprove} approveLabel={approveLabel} />
                ))}
              </div>
            </div>
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#164B35]">Community distribution areas</h4>
                <span className="rounded-full bg-[#E9A23B]/20 px-2 py-0.5 text-[10px] font-semibold text-[#8a5608]">{areas.length}</span>
              </div>
              <div className="space-y-3">
                {areas.length === 0 ? <p className="rounded-xl bg-stone-50 px-3 py-3 text-xs text-stone-600">No community area suggestions available.</p> : areas.map((item, idx) => (
                  <Card key={item.id || item._id || `community-${idx}`} item={item} type="community" fromCoords={fromCoords} selected={selectedId === (item.id || item._id)} onSelect={onSelect} onApprove={onApprove} approveLabel={approveLabel} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
