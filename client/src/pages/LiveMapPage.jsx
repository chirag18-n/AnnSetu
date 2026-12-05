import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import { MapExplorer } from '../components/MapExplorer';

export function LiveMapPage() {
  const [data, setData] = useState({ donations: [], ngos: [], communityAreas: [] });
  const [showDonations, setShowDonations] = useState(true);
  const [showNgos, setShowNgos] = useState(true);
  const [showAreas, setShowAreas] = useState(true);
  const [loading, setLoading] = useState(true);

  const loadMap = () => {
    setLoading(true);
    api
      .get('/dashboard/overview')
      .then((res) => setData(res.data.mapData || { donations: [], ngos: [], communityAreas: [] }))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMap();
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-harvest-dark">
            OpenStreetMap Live Coordination
          </p>
          <h1 className="font-display text-3xl font-bold text-forest">
            Surplus Food, NGOs & Community Zones
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowDonations((v) => !v)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              showDonations
                ? 'border-harvest bg-harvest text-forest'
                : 'border-stone-300 bg-white text-stone-600'
            }`}
          >
            Food Surplus ({data.donations.length})
          </button>
          <button
            type="button"
            onClick={() => setShowNgos((v) => !v)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              showNgos
                ? 'border-forest bg-forest text-white'
                : 'border-stone-300 bg-white text-stone-600'
            }`}
          >
            Partner NGOs ({data.ngos.length})
          </button>
          <button
            type="button"
            onClick={() => setShowAreas((v) => !v)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              showAreas
                ? 'border-amber-700 bg-amber-700 text-white'
                : 'border-stone-300 bg-white text-stone-600'
            }`}
          >
            Community Zones ({data.communityAreas.length})
          </button>
          <button
            type="button"
            onClick={loadMap}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest/20 bg-white px-3.5 py-2 text-xs font-bold text-forest hover:bg-cream"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <MapExplorer
        donations={showDonations ? data.donations : []}
        ngos={showNgos ? data.ngos : []}
        communityAreas={showAreas ? data.communityAreas : []}
        height="580px"
      />
    </div>
  );
}
