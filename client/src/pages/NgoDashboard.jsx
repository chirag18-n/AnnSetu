import { useEffect, useState } from 'react';
import { Building2, Check, Clock, MapPin, XCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { MapExplorer } from '../components/MapExplorer';

export function NgoDashboard() {
  const { user } = useAuth();
  const [availableDonations, setAvailableDonations] = useState([]);
  const [myDonations, setMyDonations] = useState([]);
  const [tab, setTab] = useState('available');
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [escalateNow, setEscalateNow] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [availRes, mineRes] = await Promise.all([
        api.get('/donations?forNgo=true'),
        api.get('/donations?mine=true'),
      ]);
      setAvailableDonations(availRes.data.donations || []);
      setMyDonations(mineRes.data.donations || []);
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleClaim = async (donationId) => {
    setMessage({ type: '', text: '' });
    try {
      await api.post(`/donations/${donationId}/claim`);
      setMessage({
        type: 'success',
        text: 'Donation claimed! An open Volunteer Pickup Task has been dispatched.',
      });
      loadAll();
      setTab('claimed');
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    }
  };

  const handleDeclineSubmit = async (e) => {
    e.preventDefault();
    if (!declineTarget) return;
    setMessage({ type: '', text: '' });
    try {
      const res = await api.post(`/donations/${declineTarget._id}/decline`, {
        reason: declineReason || 'Kitchen or cold-chain capacity full',
        escalateToCommunity: escalateNow,
      });
      setMessage({
        type: 'success',
        text: res.data.escalatedToCommunity
          ? 'Declined & escalated! Platform suggested nearby Community Areas for Coordinator approval.'
          : 'Donation declined and hidden from your feed.',
      });
      setDeclineTarget(null);
      setDeclineReason('');
      loadAll();
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    }
  };

  const activeList = tab === 'available' ? availableDonations : myDonations;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-forest p-6 text-white shadow-card sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-harvest px-3 py-0.5 text-xs font-bold uppercase text-forest">
              NGO Partner Portal
            </span>
            <StatusBadge status={user?.verificationStatus} />
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold">{user?.organizationName}</h1>
          <p className="mt-1 text-sm text-cream/85">
            Browse nearby surplus food, claim batches for your beneficiaries, or decline to trigger
            Community Route fallback.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-cream/75">Available Nearby</p>
            <p className="font-display text-2xl font-bold text-harvest">
              {availableDonations.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-cream/75">Claimed Distributions</p>
            <p className="font-display text-2xl font-bold text-white">{myDonations.length}</p>
          </div>
        </div>
      </div>

      {message.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-forest'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-white p-1 shadow-sm border border-forest/10">
          <button
            type="button"
            onClick={() => setTab('available')}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
              tab === 'available' ? 'bg-forest text-white' : 'text-forest/70 hover:text-forest'
            }`}
          >
            Available Food ({availableDonations.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('claimed')}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
              tab === 'claimed' ? 'bg-forest text-white' : 'text-forest/70 hover:text-forest'
            }`}
          >
            Track Distributions ({myDonations.length})
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {loading ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-stone-500 shadow-card">
              Loading donations...
            </div>
          ) : activeList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-8 text-center">
              <Building2 className="mx-auto h-8 w-8 text-forest/40" />
              <p className="mt-2 text-sm font-semibold text-forest">
                {tab === 'available'
                  ? 'No unclaimed surplus food right now'
                  : 'No distributions claimed yet'}
              </p>
            </div>
          ) : (
            activeList.map((d) => (
              <article
                key={d._id}
                className="overflow-hidden rounded-2xl border border-forest/15 bg-white shadow-card"
              >
                <div className="flex flex-col sm:flex-row">
                  {d.foodImage?.url && (
                    <img
                      src={d.foodImage.url}
                      alt={d.foodName}
                      className="h-44 w-full object-cover sm:h-auto sm:w-44"
                    />
                  )}
                  <div className="flex-1 p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-bold text-forest">{d.foodName}</h3>
                        <p className="text-xs font-semibold text-stone-500">
                          From {d.donor?.organizationName || d.donor?.name} • {d.mealPackets} meal
                          packets ({d.quantity} {d.unit})
                        </p>
                      </div>
                      <StatusBadge status={d.status} />
                    </div>

                    <p className="text-xs leading-relaxed text-stone-600">{d.description}</p>

                    <div className="flex flex-wrap gap-3 text-xs text-stone-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-forest" />
                        {d.pickupLocation?.address}, {d.pickupCity}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-harvest-dark" />
                        Best before {new Date(d.expiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {d.allergens?.length > 0 && (
                      <p className="text-xs text-amber-800">
                        <strong>Allergens:</strong> {d.allergens.join(', ')}
                      </p>
                    )}

                    {tab === 'available' && (
                      <div className="flex flex-wrap gap-2.5 pt-1">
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
                          Decline / Route to Community
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-forest">Pickup Locations Map</h2>
          <MapExplorer
            donations={activeList}
            ngos={user ? [user] : []}
            height="430px"
          />
        </div>
      </div>

      {/* Decline Reason Modal */}
      {declineTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleDeclineSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-forest">
              Decline “{declineTarget.foodName}”
            </h3>
            <p className="text-xs text-stone-600">
              Share why your NGO cannot take this batch. Escalating immediately suggests nearby
              underserved community distribution zones.
            </p>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-stone-600">
                Reason
              </label>
              <input
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder="e.g. Storage full / transport unavailable tonight"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>
            <label className="flex items-start gap-2.5 rounded-xl bg-cream p-3 text-xs text-forest">
              <input
                type="checkbox"
                checked={escalateNow}
                onChange={(e) => setEscalateNow(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <strong>Escalate to Community Route now</strong> (suggest nearby Community Areas to
                Coordinator)
              </span>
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
