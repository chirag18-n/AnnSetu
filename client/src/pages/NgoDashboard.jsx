import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Utensils } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Sidebar } from '../components/Sidebar';
import { StatusBadge } from '../components/StatusBadge';
import { DonationCard } from '../components/DonationCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export function NgoDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [available, setAvailable] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/donations?forNgo=true'), api.get('/donations/my-claims')])
      .then(([availRes, claimsRes]) => {
        setAvailable(availRes.data.donations || []);
        setClaims(claimsRes.data.donations || []);
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const totalClaimedMeals = claims.reduce((sum, d) => sum + (d.mealPackets || 0), 0);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <Sidebar />

      <div className="flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-forest p-6 text-white shadow-card">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-harvest px-3 py-0.5 text-xs font-bold uppercase text-forest">
                NGO Dashboard
              </span>
              <StatusBadge status={user?.verificationStatus} />
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold">{user?.organizationName}</h1>
            <p className="mt-1 text-xs text-cream/85">
              Coordinate incoming surplus claims and track active meal distributions.
            </p>
          </div>
          <Link
            to="/ngo/available"
            className="inline-flex items-center gap-2 rounded-xl bg-harvest px-4 py-2.5 text-sm font-bold text-forest hover:bg-harvest-light"
          >
            <Utensils className="h-4 w-4" />
            Browse Available Food
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase text-stone-500">Available Surplus</p>
            <p className="mt-1 font-display text-3xl font-bold text-harvest-dark">
              {available.length}
            </p>
          </div>
          <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase text-stone-500">Claimed Batches</p>
            <p className="mt-1 font-display text-3xl font-bold text-forest">{claims.length}</p>
          </div>
          <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase text-stone-500">Claimed Meal Packets</p>
            <p className="mt-1 font-display text-3xl font-bold text-forest">{totalClaimedMeals}</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-forest">Latest Claimed Donations</h2>
          <Link to="/ngo/claims" className="text-xs font-bold text-forest hover:text-harvest-dark">
            View All Claims →
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading NGO overview..." />
        ) : claims.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No claimed donations yet"
            description="Browse available surplus donations to claim meals for your community kitchen or shelter."
          />
        ) : (
          <div className="space-y-4">
            {claims.slice(0, 3).map((d) => (
              <DonationCard key={d._id} donation={d} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
