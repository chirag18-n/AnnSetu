import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Sidebar } from '../components/Sidebar';
import { DonationCard } from '../components/DonationCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export function NgoClaimsPage() {
  const { showToast } = useToast();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/donations/my-claims')
      .then((res) => setClaims(res.data.donations || []))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <Sidebar />

      <div className="flex-1 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest">NGO Claimed Donations</h1>
          <p className="text-xs text-stone-600">
            Track volunteer pickup assignment, collection, and completed distributions.
          </p>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading claimed donations..." />
        ) : claims.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No claimed donations"
            description="Claim an available donation to dispatch volunteers and track delivery."
          />
        ) : (
          <div className="space-y-4">
            {claims.map((d) => (
              <DonationCard key={d._id} donation={d} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
