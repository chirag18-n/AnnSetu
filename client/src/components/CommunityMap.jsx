import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { AlertCircle, Crosshair, Filter, Loader2, MapPin, Search, X } from 'lucide-react';

function createPinIcon(color, label) {
  return L.divIcon({
    className: 'annsetu-community-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:${color};color:#fff;font-weight:700;font-size:12px;border:3px solid #ffffff;box-shadow:0 6px 14px rgba(0,0,0,0.28);">${label}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -14],
  });
}

const ICONS = {
  ngo: createPinIcon('#164B35', 'N'),
  community: createPinIcon('#E9A23B', 'C'),
  donor: createPinIcon('#2563EB', 'D'),
};

const TYPE_META = {
  ngo: { label: 'NGOs', color: '#164B35', dot: 'bg-[#164B35]' },
  community: { label: 'Community Areas', color: '#E9A23B', dot: 'bg-[#E9A23B]' },
  donor: { label: 'Food Pickups', color: '#2563EB', dot: 'bg-[#2563EB]' },
};

export function toLatLng(coords) {
  if (!coords) return null;
  // GeoJSON Point { type: 'Point', coordinates: [lng, lat] }
  if (typeof coords === 'object' && !Array.isArray(coords) && Array.isArray(coords.coordinates)) {
    return toLatLng(coords.coordinates);
  }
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

function normalizeText(value) {
  return String(value || '').toLowerCase().trim();
}

function matchesQuery(item, query, fields) {
  if (!query) return true;
  const haystack = fields.map((f) => normalizeText(item?.[f])).join(' ');
  return haystack.includes(query);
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

function MapViewController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (Array.isArray(center) && center.length === 2 && center.every((n) => Number.isFinite(Number(n)))) {
      map.setView([Number(center[0]), Number(center[1])], zoom, { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

function EmptyOverlay({ message }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[500] flex justify-center px-4">
      <div className="pointer-events-auto max-w-md rounded-xl border border-[#164B35]/15 bg-white/95 px-4 py-3 text-center text-sm text-stone-700 shadow-lg">
        {message}
      </div>
    </div>
  );
}

/**
 * CommunityMap - independent map component for AnnSetu.
 *
 * Props:
 * - ngos: array
 * - communities/communityAreas: array
 * - donations/donorPickups: array (public pickup points only)
 * - center: [lat, lng]
 * - zoom: number
 * - height: CSS height
 * - showFilters, showSearch: boolean
 * - title, emptyMessage, className: string
 * - loading: boolean
 * - error: string | null
 * - onSelectLocation: (payload) => void
 * - enableUserLocation: boolean (shows "My location" button; uses browser permission when clicked)
 */
export default function CommunityMap({
  ngos = [],
  communities,
  communityAreas,
  donations,
  donorPickups,
  center = [28.6139, 77.209],
  zoom = 11,
  height = '520px',
  showFilters = true,
  showSearch = true,
  title = 'Community Redistribution Map',
  emptyMessage = 'No map locations to show yet. Locations will appear here when data is available.',
  className = '',
  loading = false,
  error = null,
  onSelectLocation,
  enableUserLocation = true,
}) {
  const communityItems = communities ?? communityAreas ?? [];
  const donorItems = donations ?? donorPickups ?? [];

  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ ngo: true, community: true, donor: true });
  const [activeCenter, setActiveCenter] = useState(center);
  const [activeZoom, setActiveZoom] = useState(zoom);
  const [userLocation, setUserLocation] = useState(null); // [lat,lng]
  const [locationStatus, setLocationStatus] = useState('idle'); // idle | loading | denied | unsupported | error

  useEffect(() => { setActiveCenter(center); }, [center]);
  useEffect(() => { setActiveZoom(zoom); }, [zoom]);

  const normalizedQuery = normalizeText(query);

  const filteredNgos = useMemo(
    () => (ngos || []).filter((n) => matchesQuery(n, normalizedQuery, ['name', 'organizationName', 'address', 'locality', 'contact', 'phone', 'availability'])),
    [ngos, normalizedQuery]
  );
  const filteredCommunities = useMemo(
    () => (communityItems || []).filter((a) => matchesQuery(a, normalizedQuery, ['name', 'areaName', 'locality', 'address', 'landmark', 'distributionPoint'])),
    [communityItems, normalizedQuery]
  );
  const filteredDonors = useMemo(
    () => (donorItems || []).filter((d) => matchesQuery(d, normalizedQuery, ['donorName', 'name', 'organizationName', 'foodName', 'pickupLocation', 'address', 'quantity'])),
    [donorItems, normalizedQuery]
  );

  const visible = {
    ngo: filters.ngo ? filteredNgos : [],
    community: filters.community ? filteredCommunities : [],
    donor: filters.donor ? filteredDonors : [],
  };

  const counts = { ngo: filteredNgos.length, community: filteredCommunities.length, donor: filteredDonors.length };
  const totalVisible = visible.ngo.length + visible.community.length + visible.donor.length;
  const hasAnyData = (ngos?.length || 0) + (communityItems?.length || 0) + (donorItems?.length || 0) > 0;

  const toggleFilter = (key) => setFilters((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const all = [
      ...visible.ngo.map((n) => toLatLng(n.coordinates || n.pickupLocation?.coordinates || n.location?.coordinates)),
      ...visible.community.map((n) => toLatLng(n.coordinates || n.location?.coordinates)),
      ...visible.donor.map((n) => toLatLng(n.coordinates || n.pickupLocation?.coordinates || n.location?.coordinates)),
    ].filter(Boolean);
    if (all[0]) {
      setActiveCenter(all[0]);
      setActiveZoom(13);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setActiveCenter(center);
    setActiveZoom(zoom);
  };

  const requestUserLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationStatus('unsupported');
      return;
    }
    setLocationStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(next);
        setActiveCenter(next);
        setActiveZoom(13);
        setLocationStatus('idle');
      },
      (err) => {
        setLocationStatus(err?.code === 1 ? 'denied' : 'error');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
    );
  };

  const distanceLabel = (coords) => {
    const loc = toLatLng(coords);
    if (!userLocation || !loc) return null;
    return formatDistance(haversineKm(userLocation, loc));
  };

  const handleSelect = (type, item) => {
    if (typeof onSelectLocation === 'function') {
      onSelectLocation({ type, item, coordinates: toLatLng(item.coordinates || item.pickupLocation?.coordinates || item.location?.coordinates) });
    }
  };

  return (
    <section className={`w-full ${className}`}>
      <div className="overflow-hidden rounded-2xl border border-[#164B35]/15 bg-white shadow-[0_10px_30px_-12px_rgba(22,75,53,0.18)]">
        <div className="border-b border-[#164B35]/10 bg-[#F5F1E6]/70 px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-[#164B35]/8 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#164B35]">
                <MapPin className="h-3.5 w-3.5" />
                Live location view
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#164B35]">{title}</h2>
              <p className="mt-1 text-sm text-stone-600">
                Public NGO, community distribution, and food pickup points. Private household locations are not shown.
              </p>
            </div>

            {showSearch && (
              <form onSubmit={handleSearchSubmit} className="w-full max-w-md">
                <label htmlFor="community-map-search" className="sr-only">Search locality or place</label>
                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      id="community-map-search"
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search locality, NGO, or pickup..."
                      className="w-full rounded-xl border border-[#164B35]/20 bg-white py-2.5 pl-9 pr-9 text-sm text-[#14261D] outline-none transition focus:border-[#164B35] focus:ring-2 focus:ring-[#E9A23B]/30"
                    />
                    {query && (
                      <button type="button" onClick={clearSearch} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label="Clear search">
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <button type="submit" className="rounded-xl bg-[#164B35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d5f43]">
                    Search
                  </button>
                </div>
              </form>
            )}
          </div>

          {showFilters && (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                <Filter className="h-3.5 w-3.5" />
                Filter markers
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(TYPE_META).map(([key, meta]) => {
                  const active = filters[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleFilter(key)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        active ? 'border-[#164B35]/20 bg-white text-[#164B35] shadow-sm' : 'border-transparent bg-stone-100 text-stone-500 hover:bg-stone-200'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.dot} ${active ? '' : 'opacity-40'}`} />
                      <span>{meta.label}</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-[#F5F1E6] text-[#164B35]' : 'bg-white text-stone-500'}`}>{counts[key]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-stone-600">
              <span className="font-semibold text-stone-500">Legend:</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#164B35]" />NGO</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#E9A23B]" />Community area</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />Food pickup</span>
            </div>
            {enableUserLocation && (
              <button
                type="button"
                onClick={requestUserLocation}
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-[#164B35]/20 bg-white px-2.5 py-1.5 font-semibold text-[#164B35] hover:bg-[#F5F1E6]"
              >
                {locationStatus === 'loading' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
                Use my location
              </button>
            )}
            {locationStatus === 'denied' && <span className="text-amber-700">Location permission was denied.</span>}
            {locationStatus === 'unsupported' && <span className="text-amber-700">Geolocation is not supported in this browser.</span>}
            {locationStatus === 'error' && <span className="text-amber-700">Could not get your location.</span>}
          </div>
        </div>

        <div className="relative" style={{ height }}>
          {loading && (
            <div className="absolute inset-0 z-[600] flex items-center justify-center bg-[#F5F1E6]/70">
              <div className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm font-medium text-[#164B35] shadow">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading map locations...
              </div>
            </div>
          )}
          {error && !loading && (
            <div className="absolute inset-0 z-[600] flex items-center justify-center bg-[#F5F1E6]/80 px-4">
              <div className="max-w-md rounded-xl border border-rose-200 bg-white px-4 py-4 text-center shadow">
                <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-rose-50 text-rose-700">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-rose-800">Could not load map data</p>
                <p className="mt-1 text-xs text-stone-600">{String(error)}</p>
              </div>
            </div>
          )}

          <MapContainer center={activeCenter} zoom={activeZoom} className="h-full w-full" scrollWheelZoom>
            <MapViewController center={activeCenter} zoom={activeZoom} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {userLocation && (
              <CircleMarker center={userLocation} radius={8} pathOptions={{ color: '#164B35', fillColor: '#E9A23B', fillOpacity: 0.9, weight: 2 }}>
                <Popup>
                  <div className="text-xs text-stone-700">Your approximate location (browser-provided).</div>
                </Popup>
              </CircleMarker>
            )}

            {visible.ngo.map((ngo, index) => {
              const coords = ngo.coordinates || ngo.location?.coordinates;
              const pos = toLatLng(coords);
              if (!pos) return null;
              const dist = distanceLabel(coords);
              return (
                <Marker key={ngo.id || ngo._id || `ngo-${index}`} position={pos} icon={ICONS.ngo} eventHandlers={{ click: () => handleSelect('ngo', ngo) }}>
                  <Popup>
                    <div className="min-w-[220px] space-y-1.5">
                      <span className="inline-flex rounded-full bg-[#164B35]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#164B35]">NGO</span>
                      <p className="text-sm font-bold text-[#164B35]">{ngo.name || ngo.organizationName || 'NGO'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Address:</span> {ngo.address || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Contact:</span> {ngo.contact || ngo.phone || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Availability:</span> {ngo.availability || 'Not provided'}</p>
                      {dist && <p className="text-xs text-[#164B35]"><span className="font-semibold">Approx. distance:</span> {dist}</p>}
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {visible.community.map((area, index) => {
              const coords = area.coordinates || area.location?.coordinates;
              const pos = toLatLng(coords);
              if (!pos) return null;
              const beneficiaries = area.estimatedBeneficiaries ?? area.beneficiaries;
              const dist = distanceLabel(coords);
              return (
                <Marker key={area.id || area._id || `community-${index}`} position={pos} icon={ICONS.community} eventHandlers={{ click: () => handleSelect('community', area) }}>
                  <Popup>
                    <div className="min-w-[230px] space-y-1.5">
                      <span className="inline-flex rounded-full bg-[#E9A23B]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8a5608]">Community Area</span>
                      <p className="text-sm font-bold text-[#164B35]">{area.name || area.areaName || 'Community Area'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Locality:</span> {area.locality || area.address || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Estimated people served:</span> {beneficiaries ?? 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Meal requirement:</span> {area.mealRequirement || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Public distribution point:</span> {area.landmark || area.distributionPoint || 'Not provided'}</p>
                      {dist && <p className="text-xs text-[#164B35]"><span className="font-semibold">Approx. distance:</span> {dist}</p>}
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {visible.donor.map((donor, index) => {
              const coords = donor.coordinates || donor.pickupLocation?.coordinates || donor.location?.coordinates;
              const pos = toLatLng(coords);
              if (!pos) return null;
              const dist = distanceLabel(coords);
              const quantity = donor.quantity ?? (donor.mealPackets ? `${donor.mealPackets} meal packets` : null);
              const pickupLocation = donor.pickupLocation?.address || donor.pickupLocation || donor.address || 'Not provided';
              return (
                <Marker key={donor.id || donor._id || `donor-${index}`} position={pos} icon={ICONS.donor} eventHandlers={{ click: () => handleSelect('donor', donor) }}>
                  <Popup>
                    <div className="min-w-[220px] space-y-1.5">
                      <span className="inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-800">Food Pickup</span>
                      <p className="text-sm font-bold text-[#164B35]">{donor.donorName || donor.name || donor.organizationName || 'Donor'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Food:</span> {donor.foodName || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Quantity:</span> {quantity || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Pickup location:</span> {pickupLocation}</p>
                      {dist && <p className="text-xs text-[#164B35]"><span className="font-semibold">Approx. distance:</span> {dist}</p>}
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>

          {!loading && !error && !hasAnyData && <EmptyOverlay message={emptyMessage} />}
          {!loading && !error && hasAnyData && totalVisible === 0 && (
            <EmptyOverlay message="No locations match the current search/filter. Try clearing filters or searching a different locality." />
          )}

          <div className="pointer-events-none absolute left-3 top-3 z-[500] rounded-lg bg-white/90 px-3 py-2 text-[11px] text-stone-600 shadow">
            <span className="font-semibold text-[#164B35]">{totalVisible}</span> visible location{totalVisible === 1 ? '' : 's'}
          </div>
        </div>

        <div className="border-t border-[#164B35]/10 bg-[#F5F1E6]/50 px-4 py-3 text-[11px] text-stone-600 sm:px-5">
          <span className="font-semibold text-[#164B35]">Note:</span> Map data is shown only from records provided by the application/backend. Demo records (if used) must be labeled as demonstration-only.
        </div>
      </div>
    </section>
  );
}
