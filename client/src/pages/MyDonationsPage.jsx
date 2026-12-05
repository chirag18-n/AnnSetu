import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, PlusCircle, Utensils, XCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Sidebar } from '../components/Sidebar';
import { DonationCard } from '../components/DonationCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export function MyDonationsPage() {
  const { showToast } = useToast();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDonations = () => {
    setLoading(true);
    api
      .get('/donations/mine')
      .then((res) => setDonations(res.data.donations || []))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDonations();
  }, []);

  const handleRequestCommunityFallback = async (donationId) => {
    try {
      await api.patch(`/donations/${donationId}/status`, {
        status: 'ngo_declined',
        note: 'Donor flagged no NGO response; suggested nearby community zones for coordinator approval',
      });
      showToast('Suggested nearby Community Areas for Coordinator approval.', 'success');
      loadDonations();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleCancel = async (donationId) => {
    try {
      await api.patch(`/donations/${donationId}/status`, {
        status: 'cancelled',
        note: 'Cancelled by donor',
      });
      showToast('Donation cancelled.', 'info');
      loadDonations();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <Sidebar />

      <div className="flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-forest">My Donations</h1>
            <p className="text-xs text-stone-600">
              Monitor claims, volunteer pickups, and completed deliveries.
            </p>
          </div>
          <Link
            to="/donor/create"
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-white hover:bg-forest-light"
          >
            <PlusCircle className="h-4 w-4" />
            New Donation
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading your food listings..." />
        ) : donations.length === 0 ? (
          <EmptyState
            icon={Utensils}
            title="No donations found"
            description="Create a food donation to start rescuing surplus meals."
          />
        ) : (
          <div className="space-y-4">
            {donations.map((d) => (
              <DonationCard
                key={d._id}
                donation={d}
                actions={
                  <div className="flex flex-wrap gap-2">
                    {d.status === 'available' && (
                      <button
                        type="button"
                        onClick={() => handleRequestCommunityFallback(d._id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-harvest bg-harvest/15 px-3 py-1.5 text-xs font-bold text-[#7A4B06] hover:bg-harvest/25"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        Request Community Route Approval
                      </button>
                    )}
                    {['available', 'ngo_declined'].includes(d.status) && (
                      <button
                        type="button"
                        onClick={() => handleCancel(d._id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Listing
                      </button>
                    )}
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
