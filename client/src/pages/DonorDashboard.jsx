import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Utensils } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Sidebar } from '../components/Sidebar';
import { StatusBadge } from '../components/StatusBadge';
import { DonationCard } from '../components/DonationCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export function DonorDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/donations/mine')
      .then((res) => setDonations(res.data.donations || []))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const totalPackets = donations.reduce((acc, d) => acc + (d.mealPackets || 0), 0);
  const deliveredCount = donations.filter((d) => d.status === 'delivered').length;
  const activeCount = donations.filter((d) =>
    ['available', 'claimed_by_ngo', 'ngo_declined', 'community_approved', 'pickup_assigned', 'collected'].includes(
      d.status
    )
  ).length;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <Sidebar />

      <div className="flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-forest p-6 text-white shadow-card">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-harvest px-3 py-0.5 text-xs font-bold uppercase text-forest">
                Donor Dashboard
              </span>
              <StatusBadge status={user?.verificationStatus} />
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold">
              {user?.organizationName || user?.name}
            </h1>
            <p className="mt-1 text-xs text-cream/85">
              Track active surplus food rescues and publish new meal donations.
            </p>
          </div>
          <Link
            to="/donor/create"
            className="inline-flex items-center gap-2 rounded-xl bg-harvest px-4 py-2.5 text-sm font-bold text-forest hover:bg-harvest-light"
          >
            <PlusCircle className="h-4 w-4" />
            Create Food Donation
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase text-stone-500">Active Listings</p>
            <p className="mt-1 font-display text-3xl font-bold text-forest">{activeCount}</p>
          </div>
          <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase text-stone-500">Total Meal Packets</p>
            <p className="mt-1 font-display text-3xl font-bold text-harvest-dark">{totalPackets}</p>
          </div>
          <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase text-stone-500">Completed Deliveries</p>
            <p className="mt-1 font-display text-3xl font-bold text-forest">{deliveredCount}</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-forest">Recent Donations</h2>
          <Link to="/donor/donations" className="text-xs font-bold text-forest hover:text-harvest-dark">
            View All Donations →
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading your donations..." />
        ) : donations.length === 0 ? (
          <EmptyState
            icon={Utensils}
            title="No donations posted yet"
            description="List surplus meals from your kitchen or event so nearby NGOs and volunteers can rescue them."
            action={
              <Link
                to="/donor/create"
                className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white"
              >
                <PlusCircle className="h-4 w-4" />
                Create First Donation
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {donations.slice(0, 3).map((d) => (
              <DonationCard key={d._id} donation={d} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
