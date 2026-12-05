import { useEffect, useState } from 'react';
import { CheckCircle2, Compass, MapPin, PlusCircle, ShieldCheck, Users } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';

export function CommunityCoordinatorDashboard() {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [areas, setAreas] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedAreas, setSelectedAreas] = useState({});
  const [newArea, setNewArea] = useState({
    name: '',
    city: 'New Delhi',
    address: '',
    landmark: '',
    estimatedBeneficiaries: 150,
    priorityLevel: 'high',
    contactName: '',
    contactPhone: '',
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const loadCoordinatorData = async () => {
    setLoading(true);
    try {
      const [donRes, areaRes, userRes] = await Promise.all([
        api.get('/donations'),
        api.get('/community-areas'),
        api.get('/auth/users'),
      ]);
      setDonations(donRes.data.donations || []);
      setAreas(areaRes.data.communityAreas || []);
      setUsers(userRes.data.users || []);
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoordinatorData();
  }, []);

  const needsApproval = donations.filter((d) =>
    ['ngo_declined', 'available'].includes(d.status)
  );

  const handleApproveCommunity = async (donation) => {
    const chosenAreaId =
      selectedAreas[donation._id] ||
      donation.suggestedCommunityAreas?.[0]?.area?._id ||
      areas[0]?._id;

    if (!chosenAreaId) {
      setMessage({ type: 'error', text: 'Please select a Community Area first.' });
      return;
    }

    try {
      await api.post(`/donations/${donation._id}/approve-community`, {
        communityAreaId: chosenAreaId,
      });
      setMessage({
        type: 'success',
        text: 'Community Route approved! A Volunteer Pickup Task has been dispatched.',
      });
      loadCoordinatorData();
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    }
  };

  const handleVerification = async (userId, verificationStatus) => {
    try {
      await api.patch(`/auth/users/${userId}/verification`, { verificationStatus });
      setMessage({
        type: 'success',
        text: `Updated verification status to ${verificationStatus}.`,
      });
      loadCoordinatorData();
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    }
  };

  const handleCreateArea = async (e) => {
    e.preventDefault();
    try {
      await api.post('/community-areas', {
        name: newArea.name,
        city: newArea.city,
        address: newArea.address,
        landmark: newArea.landmark,
        estimatedBeneficiaries: Number(newArea.estimatedBeneficiaries),
        priorityLevel: newArea.priorityLevel,
        localPointOfContact: {
          name: newArea.contactName,
          phone: newArea.contactPhone,
        },
      });
      setMessage({ type: 'success', text: 'New community distribution area added.' });
      setNewArea({
        name: '',
        city: 'New Delhi',
        address: '',
        landmark: '',
        estimatedBeneficiaries: 150,
        priorityLevel: 'high',
        contactName: '',
        contactPhone: '',
      });
      loadCoordinatorData();
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-forest p-6 text-white shadow-card sm:p-8">
        <div>
          <span className="rounded-full bg-harvest px-3 py-0.5 text-xs font-bold uppercase text-forest">
            Authorized Coordinator Command
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold">{user?.name}</h1>
          <p className="mt-1 text-sm text-cream/85">
            Approve Community Route distributions when NGOs are unavailable, manage Community
            Areas, and review verificationStatus.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-cream/75">Needs Routing</p>
            <p className="font-display text-2xl font-bold text-harvest">{needsApproval.length}</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-cream/75">Community Hubs</p>
            <p className="font-display text-2xl font-bold text-white">{areas.length}</p>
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

      {/* Section 1: Community Route Approvals */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-harvest-dark" />
          <h2 className="font-display text-2xl font-bold text-forest">
            Community Route Approvals
          </h2>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-6 text-sm text-stone-500">Loading queue...</div>
        ) : needsApproval.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-6 text-sm text-stone-600">
            All surplus donations are currently routed or delivered.
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {needsApproval.map((d) => {
              const suggestions = d.suggestedCommunityAreas || [];
              const options =
                suggestions.length > 0
                  ? suggestions.map((s) => ({
                      _id: s.area?._id,
                      label: `${s.area?.name} (${s.distanceKm} km • ${s.area?.estimatedBeneficiaries} people)`,
                    }))
                  : areas.map((a) => ({
                      _id: a._id,
                      label: `${a.name} (${a.city} • ${a.estimatedBeneficiaries} people)`,
                    }));

              const currentSelected = selectedAreas[d._id] || options[0]?._id || '';

              return (
                <article
                  key={d._id}
                  className="rounded-2xl border border-harvest/40 bg-white p-5 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-forest">{d.foodName}</h3>
                      <p className="text-xs text-stone-500">
                        {d.mealPackets} meal packets • {d.pickupCity} •{' '}
                        {d.donor?.organizationName || d.donor?.name}
                      </p>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>

                  {d.declinedByNgos?.length > 0 && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      Declined by {d.declinedByNgos.length} NGO(s):{' '}
                      {d.declinedByNgos.map((x) => x.reason).join('; ')}
                    </p>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-stone-600">
                      Suggested Nearby Community Area
                    </label>
                    <select
                      value={currentSelected}
                      onChange={(e) =>
                        setSelectedAreas((prev) => ({ ...prev, [d._id]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none"
                    >
                      {options.map((opt) => (
                        <option key={opt._id} value={opt._id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleApproveCommunity(d)}
                    className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-white hover:bg-forest-light"
                  >
                    <CheckCircle2 className="h-4 w-4 text-harvest" />
                    Approve Community Distribution & Dispatch Volunteer
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Verification Status Queue & Community Areas */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card lg:col-span-7">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-forest" />
            <h2 className="font-display text-2xl font-bold text-forest">
              Organization & Identity Verification
            </h2>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Manage <code className="font-semibold">verificationStatus</code> without storing raw
            government ID numbers or ID photos.
          </p>

          <div className="mt-4 divide-y divide-stone-100">
            {users
              .filter((u) => u.role !== 'coordinator')
              .map((u) => (
                <div
                  key={u._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-forest">
                      {u.organizationName || u.name}{' '}
                      <span className="text-xs font-semibold uppercase text-stone-500">
                        ({u.role})
                      </span>
                    </p>
                    <p className="text-xs text-stone-500">
                      {u.email} • {u.phone} • {u.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={u.verificationStatus} />
                    {u.verificationStatus !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => handleVerification(u._id, 'verified')}
                        className="rounded-lg bg-forest px-2.5 py-1 text-xs font-bold text-white hover:bg-forest-light"
                      >
                        Verify
                      </button>
                    )}
                    {u.verificationStatus !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => handleVerification(u._id, 'rejected')}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>

        <section className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card lg:col-span-5 space-y-5">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-harvest-dark" />
            <h2 className="font-display text-2xl font-bold text-forest">Add Community Area</h2>
          </div>

          <form onSubmit={handleCreateArea} className="space-y-3">
            <input
              required
              value={newArea.name}
              onChange={(e) => setNewArea((p) => ({ ...p, name: e.target.value }))}
              placeholder="Community Hub / Shelter Name *"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                value={newArea.city}
                onChange={(e) => setNewArea((p) => ({ ...p, city: e.target.value }))}
                placeholder="City *"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
              <select
                value={newArea.priorityLevel}
                onChange={(e) => setNewArea((p) => ({ ...p, priorityLevel: e.target.value }))}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="normal">Normal Priority</option>
              </select>
            </div>
            <input
              required
              value={newArea.address}
              onChange={(e) => setNewArea((p) => ({ ...p, address: e.target.value }))}
              placeholder="Address *"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={newArea.contactName}
                onChange={(e) => setNewArea((p) => ({ ...p, contactName: e.target.value }))}
                placeholder="Local Contact Name"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
              <input
                value={newArea.contactPhone}
                onChange={(e) => setNewArea((p) => ({ ...p, contactPhone: e.target.value }))}
                placeholder="Contact Phone"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-harvest px-4 py-2.5 text-xs font-bold text-forest hover:bg-harvest-light"
            >
              <PlusCircle className="h-4 w-4" />
              Save Community Distribution Zone
            </button>
          </form>

          <div className="space-y-2 pt-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Active Zones ({areas.length})
            </p>
            {areas.map((a) => (
              <div key={a._id} className="rounded-xl bg-cream/60 p-3 text-xs">
                <p className="font-bold text-forest flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-harvest-dark" />
                  {a.name}
                </p>
                <p className="text-stone-600">
                  {a.address}, {a.city} • ~{a.estimatedBeneficiaries} people ({a.priorityLevel})
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
