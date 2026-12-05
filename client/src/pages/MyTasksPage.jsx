import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, MapPin, PackageCheck } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Sidebar } from '../components/Sidebar';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export function MyTasksPage() {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [notesByTask, setNotesByTask] = useState({});
  const [loading, setLoading] = useState(true);

  const loadTasks = () => {
    setLoading(true);
    api
      .get('/tasks/mine')
      .then((res) => setTasks(res.data.tasks || []))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleStatusUpdate = async (task, status) => {
    try {
      await api.patch(`/tasks/${task._id}/status`, {
        status,
        deliveryNotes: notesByTask[task._id] || '',
        packetsDelivered: task.donation?.mealPackets || 0,
      });
      showToast(
        status === 'collected'
          ? 'Marked as collected from donor!'
          : 'Delivery confirmed! Impact counters updated.',
        'success'
      );
      loadTasks();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <Sidebar />

      <div className="flex-1 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest">My Pickup Tasks</h1>
          <p className="text-xs text-stone-600">
            Update task status from accepted to collected and delivered.
          </p>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading your tasks..." />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No tasks assigned to you"
            description="Accept an open pickup mission from Available Pickup Tasks."
          />
        ) : (
          <div className="space-y-4">
            {tasks.map((task) => (
              <article
                key={task._id}
                className="rounded-2xl border border-forest/15 bg-white p-5 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={task.routeType} />
                      <StatusBadge status={task.status} />
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-forest">
                      {task.donation?.foodName}
                    </h2>
                    <p className="text-xs text-stone-500">
                      {task.donation?.mealPackets} meal packets • {task.pickupCity}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 rounded-xl bg-cream/60 p-3.5 text-xs sm:grid-cols-2">
                  <div>
                    <p className="font-bold uppercase tracking-wider text-forest">Pickup</p>
                    <p className="mt-1 font-semibold text-stone-800">
                      {task.donation?.donor?.organizationName || task.donation?.donor?.name}
                    </p>
                    <p className="text-stone-600">{task.pickupAddress}</p>
                    <p className="text-stone-500">Phone: {task.donation?.donor?.phone}</p>
                  </div>
                  <div>
                    <p className="font-bold uppercase tracking-wider text-harvest-dark">Dropoff</p>
                    <p className="mt-1 font-semibold text-stone-800">{task.dropoffName}</p>
                    <p className="text-stone-600">{task.dropoffAddress}</p>
                    {task.destinationCommunityArea?.localPointOfContact?.name && (
                      <p className="text-stone-500">
                        POC: {task.destinationCommunityArea.localPointOfContact.name} (
                        {task.destinationCommunityArea.localPointOfContact.phone})
                      </p>
                    )}
                  </div>
                </div>

                {task.status === 'accepted' && (
                  <button
                    type="button"
                    onClick={() => handleStatusUpdate(task, 'collected')}
                    className="inline-flex items-center gap-2 rounded-xl bg-harvest px-4 py-2.5 text-xs font-bold text-forest hover:bg-harvest-light"
                  >
                    <PackageCheck className="h-4 w-4" />
                    Mark Collected
                  </button>
                )}

                {task.status === 'collected' && (
                  <div className="space-y-2.5">
                    <input
                      value={notesByTask[task._id] || ''}
                      onChange={(e) =>
                        setNotesByTask((prev) => ({ ...prev, [task._id]: e.target.value }))
                      }
                      placeholder="Delivery notes (e.g. Received by shelter coordinator)"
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
                    Delivered on {new Date(task.deliveredAt).toLocaleString()}
                    {task.deliveryNotes ? ` — “${task.deliveryNotes}”` : ''}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
