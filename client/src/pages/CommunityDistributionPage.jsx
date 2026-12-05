import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Compass, MapPin, PlusCircle, ShieldCheck } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import CommunityMap from '../components/CommunityMap';

export function CommunityDistributionPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isCoordinator = user?.role === 'coordinator';

  const [areas, setAreas] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [donorPickups, setDonorPickups] = useState([]);
  const [mapError, setMapError] = useState(null);
  const [donations, setDonations] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedAreas, setSelectedAreas] = useState({});
  const [newArea, setNewArea] = useState({
    name: '',
    city: 'Bhopal',
    address: '',
    estimatedBeneficiaries: 150,
    priorityLevel: 'high',
    contactName: '',
    contactPhone: '',
  });
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    setMapError(null);
    try {
      const [areasRes, ngosRes, nearbyRes] = await Promise.all([
        api.get('/locations/communities'),
        api.get('/locations/ngos'),
        api.get('/locations/nearby?lng=77.4126&lat=23.2599&maxDistanceKm=50&type=donations'),
      ]);
      setAreas(areasRes.data.communityAreas || []);
      setNgos(ngosRes.data.ngos || []);
      setDonorPickups(nearbyRes.data.donorPickups || []);

      if (isCoordinator) {
        const [donRes, usersRes] = await Promise.all([
          api.get('/donations'),
          api.get('/auth/users'),
        ]);
        setDonations(donRes.data.donations || []);
        setUsers(usersRes.data.users || []);
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to load community locations from backend.');
      setMapError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isCoordinator]);

  const needsApproval = donations.filter(
    (d) =>
      ['ngo_declined', 'available'].includes(d.status) &&
      new Date(d.expiryTime).getTime() > Date.now()
  );

  const handleApproveCommunity = async (donation) => {
    const chosenAreaId =
      selectedAreas[donation._id] ||
      donation.suggestedCommunityAreas?.[0]?.area?._id ||
      areas[0]?._id;

    if (!chosenAreaId) {
      showToast('Select a Community Area first.', 'error');
      return;
    }

    try {
      await api.post(`/donations/${donation._id}/community-distribution`, {
        communityAreaId: chosenAreaId,
      });
      showToast('Community Distribution approved & Volunteer Pickup Task created!', 'success');
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleVerification = async (userId, verificationStatus) => {
    try {
      await api.patch(`/auth/users/${userId}/verification`, { verificationStatus });
      showToast(`Updated verificationStatus to ${verificationStatus}.`, 'success');
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleCreateArea = async (e) => {
    e.preventDefault();
    try {
      await api.post('/locations/communities', {
        name: newArea.name,
        city: newArea.city,
        address: newArea.address,
        estimatedBeneficiaries: Number(newArea.estimatedBeneficiaries),
        priorityLevel: newArea.priorityLevel,
        localPointOfContact: {
          name: newArea.contactName,
          phone: newArea.contactPhone,
        },
      });
      showToast('Community distribution zone created.', 'success');
      setNewArea({
        name: '',
        city: 'Bhopal',
        address: '',
        estimatedBeneficiaries: 150,
        priorityLevel: 'high',
        contactName: '',
        contactPhone: '',
      });
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-forest p-6 text-white shadow-card sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-harvest/20 px-3 py-1 text-xs font-bold uppercase text-harvest-light">
          <Compass className="h-3.5 w-3.5" />
          Community Distribution Network
        </span>
        <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
          Authorized Community Route & Distribution Map
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-cream/85">
          When NGOs are unavailable or decline a batch, AnnSetu suggests nearby underserved
          community zones. Food is never automatically redirected — authorized coordinators explicitly
          approve each community destination before volunteers collect.
        </p>
      </div>

      {/* Live CommunityMap connected to /api/locations/* */}
      <CommunityMap
        ngos={ngos}
        communityAreas={areas}
        donorPickups={donorPickups}
        center={[23.2599, 77.4126]}
        zoom={12}
        height="460px"
        loading={loading}
        error={mapError}
        emptyMessage="No active NGOs, community zones, or public pickup locations are currently available."
      />

      {loading ? (
        <LoadingSpinner label="Loading community distribution zones..." />
      ) : (
        <>
          {isCoordinator && (
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-forest">
                Coordinator Approval Queue ({needsApproval.length})
              </h2>
              {needsApproval.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-6 text-sm text-stone-600">
                  No unexpired batches awaiting community approval right now.
                </div>
              ) : (
                <div className="grid gap-5 lg:grid-cols-2">
                  {needsApproval.map((d) => {
                    const suggestions = d.suggestedCommunityAreas || [];
                    const options =
                      suggestions.length > 0
                        ? suggestions.map((s) => ({
                            _id: s.area?._id,
                            label: `${s.area?.name} (${s.distanceKm} km • ${s.area?.estimatedBeneficiaries} beneficiaries)`,
                          }))
                        : areas.map((a) => ({
                            _id: a._id,
                            label: `${a.name} (${a.city} • ${a.estimatedBeneficiaries} beneficiaries)`,
                          }));
                    const selected = selectedAreas[d._id] || options[0]?._id || '';

                    return (
                      <article
                        key={d._id}
                        className="space-y-3 rounded-2xl border border-harvest/40 bg-white p-5 shadow-card"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-lg font-bold text-forest">{d.foodName}</h3>
                            <p className="text-xs text-stone-500">
                              {d.mealPackets} meal packets • {d.pickupCity}
                            </p>
                          </div>
                          <StatusBadge status={d.status} />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase text-stone-600">
                            Select Approved Community Area
                          </label>
                          <select
                            value={selected}
                            onChange={(e) =>
                              setSelectedAreas((p) => ({ ...p, [d._id]: e.target.value }))
                            }
                            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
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
                          Approve Community Distribution
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <div className="grid gap-8 lg:grid-cols-12">
            <section className="space-y-4 lg:col-span-7">
              <h2 className="font-display text-2xl font-bold text-forest">
                Active Community Distribution Areas ({areas.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {areas.map((area) => (
                  <div
                    key={area._id}
                    className="space-y-2 rounded-2xl border border-forest/15 bg-white p-5 shadow-card"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold uppercase text-harvest-dark">
                        <MapPin className="h-3.5 w-3.5" />
                        {area.city}
                      </span>
                      <StatusBadge status={area.priorityLevel} />
                    </div>
                    <h3 className="text-base font-bold text-forest">{area.name}</h3>
                    <p className="text-xs text-stone-600">{area.address}</p>
                    <p className="text-xs font-semibold text-stone-700">
                      ~{area.estimatedBeneficiaries} beneficiaries • {area.totalMealsReceived || 0}{' '}
                      meals received
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-6 lg:col-span-5">
              <div className="space-y-3 rounded-2xl border border-forest/15 bg-white p-5 shadow-card">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-forest" />
                  <h2 className="font-display text-xl font-bold text-forest">
                    Partner NGO Directory ({ngos.length})
                  </h2>
                </div>
                <div className="space-y-2.5">
                  {ngos.map((ngo) => (
                    <div key={ngo._id} className="rounded-xl bg-cream/60 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-forest">{ngo.organizationName}</p>
                        <StatusBadge status={ngo.verificationStatus} />
                      </div>
                      <p className="mt-1 text-stone-600">
                        {ngo.address}, {ngo.city}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {isCoordinator && (
            <div className="grid gap-8 lg:grid-cols-12">
              <section className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card lg:col-span-7">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-forest" />
                  <h2 className="font-display text-2xl font-bold text-forest">
                    Verification Status Queue
                  </h2>
                </div>
                <div className="mt-4 divide-y divide-stone-100">
                  {users
                    .filter((u) => u.role !== 'coordinator')
                    .map((u) => (
                      <div
                        key={u._id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-forest">
                            {u.organizationName || u.name} ({u.role})
                          </p>
                          <p className="text-xs text-stone-500">
                            {u.email} • {u.city}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={u.verificationStatus} />
                          {u.verificationStatus !== 'verified' && (
                            <button
                              type="button"
                              onClick={() => handleVerification(u._id, 'verified')}
                              className="rounded-lg bg-forest px-2.5 py-1 text-xs font-bold text-white"
                            >
                              Verify
                            </button>
                          )}
                          {u.verificationStatus !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => handleVerification(u._id, 'rejected')}
                              className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-700"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </section>

              <section className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card lg:col-span-5">
                <h2 className="font-display text-xl font-bold text-forest">
                  Add Community Distribution Zone
                </h2>
                <form onSubmit={handleCreateArea} className="mt-4 space-y-3">
                  <input
                    required
                    value={newArea.name}
                    onChange={(e) => setNewArea((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Zone / Shelter Name *"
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
                      onChange={(e) =>
                        setNewArea((p) => ({ ...p, priorityLevel: e.target.value }))
                      }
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
                      placeholder="Contact Name"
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
                    Save Community Area
                  </button>
                </form>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
