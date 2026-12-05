import { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { Filter, MapPin, Search, X } from 'lucide-react';
import { demoMapData } from './mapDemoData';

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

function toLatLng(coords) {
  if (!coords) return null;
  if (Array.isArray(coords) && coords.length >= 2) {
    const [a, b] = coords.map(Number);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    // Heuristic: GeoJSON is [lng, lat]. If first value looks like lat (> 60 unlikely for lng in India demo but general), prefer [lat,lng] when obvious.
    // For India demo data we use [lng,lat]. Also support explicit {lat,lng}.
    // If abs(a) <= 90 and abs(b) > 90, treat as [lat,lng].
    if (Math.abs(a) <= 90 && Math.abs(b) > 90) return [a, b];
    return [b, a]; // [lng,lat] -> [lat,lng]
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
      <div className="pointer-events-auto rounded-xl border border-[#164B35]/15 bg-white/95 px-4 py-3 text-center text-sm text-stone-700 shadow-lg">
        {message}
      </div>
    </div>
  );
}

/**
 * CommunityMap - independent map component for AnnSetu.
 *
 * Props:
 * - ngos: array of NGO records
 * - communityAreas: array of community distribution area records
 * - donorPickups: array of donor pickup records (public pickup points only)
 * - center: [lat, lng]
 * - zoom: number
 * - height: CSS height
 * - showFilters: boolean
 * - showSearch: boolean
 * - title: string
 * - emptyMessage: string
 * - className: string
 */
export default function CommunityMap({
  ngos = demoMapData.ngos,
  communityAreas = demoMapData.communityAreas,
  donorPickups = demoMapData.donorPickups,
  center = [28.6139, 77.209],
  zoom = 11,
  height = '520px',
  showFilters = true,
  showSearch = true,
  title = 'Community Redistribution Map',
  emptyMessage = 'No map locations to show yet. Locations will appear here when data is available.',
  className = '',
}) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ ngo: true, community: true, donor: true });
  const [activeCenter, setActiveCenter] = useState(center);
  const [activeZoom, setActiveZoom] = useState(zoom);

  useEffect(() => {
    setActiveCenter(center);
  }, [center]);
  useEffect(() => {
    setActiveZoom(zoom);
  }, [zoom]);

  const normalizedQuery = normalizeText(query);

  const filteredNgos = useMemo(
    () => (ngos || []).filter((n) => matchesQuery(n, normalizedQuery, ['name', 'organizationName', 'address', 'locality', 'contact', 'availability'])),
    [ngos, normalizedQuery]
  );
  const filteredCommunities = useMemo(
    () => (communityAreas || []).filter((a) => matchesQuery(a, normalizedQuery, ['name', 'areaName', 'locality', 'address', 'landmark'])),
    [communityAreas, normalizedQuery]
  );
  const filteredDonors = useMemo(
    () => (donorPickups || []).filter((d) => matchesQuery(d, normalizedQuery, ['donorName', 'name', 'foodName', 'pickupLocation', 'address', 'quantity'])),
    [donorPickups, normalizedQuery]
  );

  const visible = {
    ngo: filters.ngo ? filteredNgos : [],
    community: filters.community ? filteredCommunities : [],
    donor: filters.donor ? filteredDonors : [],
  };

  const counts = {
    ngo: filteredNgos.length,
    community: filteredCommunities.length,
    donor: filteredDonors.length,
  };

  const totalVisible = visible.ngo.length + visible.community.length + visible.donor.length;
  const hasAnyData = (ngos?.length || 0) + (communityAreas?.length || 0) + (donorPickups?.length || 0) > 0;

  const toggleFilter = (key) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    // Move map to first matching visible result for a helpful search experience.
    const all = [
      ...visible.ngo.map((n) => toLatLng(n.coordinates)),
      ...visible.community.map((n) => toLatLng(n.coordinates)),
      ...visible.donor.map((n) => toLatLng(n.coordinates)),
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
                      <button
                        type="button"
                        onClick={clearSearch}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#164B35] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d5f43]"
                  >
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
                        active
                          ? 'border-[#164B35]/20 bg-white text-[#164B35] shadow-sm'
                          : 'border-transparent bg-stone-100 text-stone-500 hover:bg-stone-200'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.dot} ${active ? '' : 'opacity-40'}`} />
                      <span>{meta.label}</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? 'bg-[#F5F1E6] text-[#164B35]' : 'bg-white text-stone-500'}`}>
                        {counts[key]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="relative" style={{ height }}>
          <MapContainer center={activeCenter} zoom={activeZoom} className="h-full w-full" scrollWheelZoom>
            <MapViewController center={activeCenter} zoom={activeZoom} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {visible.ngo.map((ngo, index) => {
              const pos = toLatLng(ngo.coordinates);
              if (!pos) return null;
              return (
                <Marker key={ngo.id || ngo._id || `ngo-${index}`} position={pos} icon={ICONS.ngo}>
                  <Popup>
                    <div className="min-w-[210px] space-y-1.5">
                      <span className="inline-flex rounded-full bg-[#164B35]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#164B35]">
                        NGO
                      </span>
                      <p className="text-sm font-bold text-[#164B35]">{ngo.name || ngo.organizationName || 'NGO'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Address:</span> {ngo.address || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Contact:</span> {ngo.contact || ngo.phone || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Availability:</span> {ngo.availability || 'Not provided'}</p>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {visible.community.map((area, index) => {
              const pos = toLatLng(area.coordinates);
              if (!pos) return null;
              const beneficiaries = area.estimatedBeneficiaries ?? area.beneficiaries;
              return (
                <Marker key={area.id || area._id || `community-${index}`} position={pos} icon={ICONS.community}>
                  <Popup>
                    <div className="min-w-[220px] space-y-1.5">
                      <span className="inline-flex rounded-full bg-[#E9A23B]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8a5608]">
                        Community Area
                      </span>
                      <p className="text-sm font-bold text-[#164B35]">{area.name || area.areaName || 'Community Area'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Locality:</span> {area.locality || area.address || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Estimated people served:</span> {beneficiaries ?? 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Meal requirement:</span> {area.mealRequirement || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Public distribution point:</span> {area.landmark || area.distributionPoint || 'Not provided'}</p>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {visible.donor.map((donor, index) => {
              const pos = toLatLng(donor.coordinates);
              if (!pos) return null;
              return (
                <Marker key={donor.id || donor._id || `donor-${index}`} position={pos} icon={ICONS.donor}>
                  <Popup>
                    <div className="min-w-[210px] space-y-1.5">
                      <span className="inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-800">
                        Food Pickup
                      </span>
                      <p className="text-sm font-bold text-[#164B35]">{donor.donorName || donor.name || 'Donor'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Food:</span> {donor.foodName || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Quantity:</span> {donor.quantity || 'Not provided'}</p>
                      <p className="text-xs text-stone-600"><span className="font-semibold text-stone-700">Pickup location:</span> {donor.pickupLocation || donor.address || 'Not provided'}</p>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>

          {!hasAnyData && <EmptyOverlay message={emptyMessage} />}
          {hasAnyData && totalVisible === 0 && (
            <EmptyOverlay message="No locations match the current search/filter. Try clearing filters or searching a different locality." />
          )}

          <div className="pointer-events-none absolute left-3 top-3 z-[500] rounded-lg bg-white/90 px-3 py-2 text-[11px] text-stone-600 shadow">
            <span className="font-semibold text-[#164B35]">{totalVisible}</span> visible location{totalVisible === 1 ? '' : 's'}
          </div>
        </div>

        <div className="border-t border-[#164B35]/10 bg-[#F5F1E6]/50 px-4 py-3 text-[11px] text-stone-600 sm:px-5">
          <span className="font-semibold text-[#164B35]">Note:</span> Demo records are labeled for demonstration only. Connect real backend data before production use.
        </div>
      </div>
    </section>
  );
}
