import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Navigation, PackageCheck, Truck } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { MapExplorer } from '../components/MapExplorer';

export function VolunteerDashboard() {
  const { user } = useAuth();
  const [openTasks, setOpenTasks] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [tab, setTab] = useState('open');
  const [notesByTask, setNotesByTask] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const [openRes, mineRes] = await Promise.all([
        api.get('/tasks?scope=open'),
        api.get('/tasks?scope=mine'),
      ]);
      setOpenTasks(openRes.data.tasks || []);
      setMyTasks(mineRes.data.tasks || []);
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleAccept = async (taskId) => {
    setMessage({ type: '', text: '' });
    try {
      await api.post(`/tasks/${taskId}/accept`);
      setMessage({ type: 'success', text: 'Pickup task accepted! Head to the pickup location.' });
      await loadTasks();
      setTab('mine');
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    }
  };

  const handleStatusUpdate = async (task, nextStatus) => {
    setMessage({ type: '', text: '' });
    try {
      await api.patch(`/tasks/${task._id}/status`, {
        status: nextStatus,
        deliveryNotes: notesByTask[task._id] || '',
        packetsDelivered: task.donation?.mealPackets || 0,
      });
      setMessage({
        type: 'success',
        text:
          nextStatus === 'collected'
            ? 'Marked as collected! Proceed to dropoff destination.'
            : 'Delivery completed! Thank you for serving the community.',
      });
      loadTasks();
    } catch (err) {
      setMessage({ type: 'error', text: getApiErrorMessage(err) });
    }
  };

  const currentList = tab === 'open' ? openTasks : myTasks;
  const routes = currentList.map((t) => ({
    from: t.pickupCoordinates,
    to: t.dropoffCoordinates,
    routeType: t.routeType,
  }));

  const mapDonations = currentList
    .filter((t) => t.donation)
    .map((t) => ({
      ...t.donation,
      pickupLocation: {
        address: t.pickupAddress,
        coordinates: { type: 'Point', coordinates: t.pickupCoordinates },
      },
    }));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-forest p-6 text-white shadow-card sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-harvest px-3 py-0.5 text-xs font-bold uppercase text-forest">
              Volunteer Runner Corps
            </span>
            <StatusBadge status={user?.verificationStatus} />
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold">{user?.name}</h1>
          <p className="mt-1 text-sm text-cream/85">
            Accept nearby pickup missions, collect surplus meals safely, and confirm community or NGO
            delivery.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-cream/75">Open Missions</p>
            <p className="font-display text-2xl font-bold text-harvest">{openTasks.length}</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-cream/75">My Missions</p>
            <p className="font-display text-2xl font-bold text-white">{myTasks.length}</p>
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

      <div className="inline-flex rounded-xl border border-forest/10 bg-white p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setTab('open')}
          className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
            tab === 'open' ? 'bg-forest text-white' : 'text-forest/70 hover:text-forest'
          }`}
        >
          Open Pickup Tasks ({openTasks.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('mine')}
          className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
            tab === 'mine' ? 'bg-forest text-white' : 'text-forest/70 hover:text-forest'
          }`}
        >
          My Assigned Tasks ({myTasks.length})
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {loading ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-stone-500 shadow-card">
              Loading pickup tasks...
            </div>
          ) : currentList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-8 text-center">
              <Truck className="mx-auto h-8 w-8 text-forest/40" />
              <p className="mt-2 text-sm font-semibold text-forest">
                {tab === 'open' ? 'No open pickup tasks right now' : 'No assigned tasks yet'}
              </p>
            </div>
          ) : (
            currentList.map((task) => (
              <article
                key={task._id}
                className="rounded-2xl border border-forest/15 bg-white p-5 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={task.routeType} />
                      <StatusBadge status={task.status} />
                      {task.distanceKm > 0 && (
                        <span className="text-xs font-semibold text-stone-500">
                          ~{task.distanceKm} km route
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-forest">
                      {task.donation?.foodName || 'Food Rescue Mission'}
                    </h3>
                    <p className="text-xs text-stone-500">
                      {task.donation?.mealPackets} meal packets • {task.donation?.quantity}{' '}
                      {task.donation?.unit}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 rounded-xl bg-cream/60 p-3.5 text-xs sm:grid-cols-2">
                  <div>
                    <p className="font-bold uppercase tracking-wider text-forest">Pickup From</p>
                    <p className="mt-1 font-semibold text-stone-800">
                      {task.donation?.donor?.organizationName || task.donation?.donor?.name}
                    </p>
                    <p className="text-stone-600">{task.pickupAddress}</p>
                    {task.donation?.pickupInstructions && (
                      <p className="mt-1 italic text-stone-500">
                        Note: {task.donation.pickupInstructions}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="font-bold uppercase tracking-wider text-harvest-dark">
                      Deliver To ({task.destinationType === 'ngo' ? 'NGO' : 'Community Area'})
                    </p>
                    <p className="mt-1 font-semibold text-stone-800">{task.dropoffName}</p>
                    <p className="text-stone-600">{task.dropoffAddress}</p>
                    {task.destinationCommunityArea?.localPointOfContact?.name && (
                      <p className="mt-1 text-stone-600">
                        POC: {task.destinationCommunityArea.localPointOfContact.name} (
                        {task.destinationCommunityArea.localPointOfContact.phone})
                      </p>
                    )}
                  </div>
                </div>

                {task.status === 'open' && (
                  <button
                    type="button"
                    onClick={() => handleAccept(task._id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-white hover:bg-forest-light"
                  >
                    <Navigation className="h-4 w-4" />
                    Accept Pickup Task
                  </button>
                )}

                {task.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() => handleStatusUpdate(task, 'collected')}
                    className="inline-flex items-center gap-2 rounded-xl bg-harvest px-4 py-2.5 text-xs font-bold text-forest hover:bg-harvest-light"
                  >
                    <PackageCheck className="h-4 w-4" />
                    Mark Collected from Donor
                  </button>
                )}

                {task.status === 'collected' && (
                  <div className="space-y-2.5">
                    <input
                      value={notesByTask[task._id] || ''}
                      onChange={(e) =>
                        setNotesByTask((prev) => ({ ...prev, [task._id]: e.target.value }))
                      }
                      placeholder="Delivery note (e.g. Handed over to shelter coordinator)"
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-xs focus:border-forest focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(task, 'delivered')}
                      className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-white hover:bg-forest-light"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Delivered ({task.donation?.mealPackets} packets)
                    </button>
                  </div>
                )}

                {task.status === 'delivered' && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest">
                    <MapPin className="h-4 w-4 text-harvest-dark" />
                    Completed at {new Date(task.deliveredAt).toLocaleString()}
                    {task.deliveryNotes ? ` — “${task.deliveryNotes}”` : ''}
                  </p>
                )}
              </article>
            ))
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-forest">Pickup & Dropoff Routes</h2>
          <MapExplorer donations={mapDonations} routes={routes} height="450px" />
        </div>
      </div>
    </div>
  );
}
