import { useEffect, useState } from 'react';
import { Check, Utensils, XCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Sidebar } from '../components/Sidebar';
import { DonationCard } from '../components/DonationCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export function AvailableDonationsPage() {
  const { showToast } = useToast();
  const [donations, setDonations] = useState([]);
  const [cityFilter, setCityFilter] = useState('');
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [escalateNow, setEscalateNow] = useState(true);
  const [loading, setLoading] = useState(true);

  const loadAvailable = () => {
    setLoading(true);
    const query = cityFilter ? `&city=${encodeURIComponent(cityFilter)}` : '';
    api
      .get(`/donations?forNgo=true${query}`)
      .then((res) => setDonations(res.data.donations || []))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAvailable();
  }, []);

  const handleClaim = async (donationId) => {
    try {
      await api.patch(`/donations/${donationId}/claim`);
      showToast('Donation claimed atomically! Open volunteer pickup task created.', 'success');
      loadAvailable();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
      loadAvailable();
    }
  };

  const handleDeclineSubmit = async (e) => {
    e.preventDefault();
    if (!declineTarget) return;
    try {
      const res = await api.patch(`/donations/${declineTarget._id}/decline`, {
        reason: declineReason || 'Kitchen capacity / logistics unavailable',
        escalateToCommunity: escalateNow,
      });
      showToast(
        res.data.awaitingCommunityApproval
          ? 'Declined. Suggested Community Areas queued for Coordinator approval.'
          : 'Donation declined and hidden from your feed.',
        'info'
      );
      setDeclineTarget(null);
      setDeclineReason('');
      loadAvailable();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <Sidebar />

      <div className="flex-1 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-forest">Available Donations</h1>
            <p className="text-xs text-stone-600">
              Non-expired surplus listings open for NGO claiming.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="Filter by city..."
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs focus:border-forest focus:outline-none"
            />
            <button
              type="button"
              onClick={loadAvailable}
              className="rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white hover:bg-forest-light"
            >
              Filter
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Fetching unexpired food listings..." />
        ) : donations.length === 0 ? (
          <EmptyState
            icon={Utensils}
            title="No available food batches right now"
            description="Check back shortly or clear your city filter to view all available listings."
          />
        ) : (
          <div className="space-y-4">
            {donations.map((d) => (
              <DonationCard
                key={d._id}
                donation={d}
                actions={
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleClaim(d._id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white hover:bg-forest-light"
                    >
                      <Check className="h-4 w-4" />
                      Claim Donation
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeclineTarget(d)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100"
                    >
                      <XCircle className="h-4 w-4" />
                      Decline
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>

      {declineTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleDeclineSubmit}
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="font-display text-xl font-bold text-forest">
              Decline “{declineTarget.foodName}”
            </h3>
            <p className="text-xs text-stone-600">
              Declining notifies coordinators when NGOs lack capacity. Food is never auto-redirected
              without authorized coordinator approval.
            </p>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-stone-600">
                Reason
              </label>
              <input
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder="e.g. Storage full / transport unavailable"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <label className="flex items-start gap-2.5 rounded-xl bg-cream p-3 text-xs text-forest">
              <input
                type="checkbox"
                checked={escalateNow}
                onChange={(e) => setEscalateNow(e.target.checked)}
                className="mt-0.5"
              />
              <span>Suggest nearby Community Distribution Zones for Coordinator approval</span>
            </label>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeclineTarget(null)}
                className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold text-stone-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-forest px-4 py-2 text-xs font-bold text-white"
              >
                Confirm Decline
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
