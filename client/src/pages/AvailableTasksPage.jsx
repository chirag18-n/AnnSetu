import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation, Truck } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Sidebar } from '../components/Sidebar';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export function AvailableTasksPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTasks = () => {
    setLoading(true);
    api
      .get('/tasks/available')
      .then((res) => setTasks(res.data.tasks || []))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleAccept = async (taskId) => {
    try {
      await api.patch(`/tasks/${taskId}/accept`);
      showToast('Pickup task accepted! Proceed to pickup address.', 'success');
      navigate('/volunteer/tasks');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
      loadTasks();
    }
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <Sidebar />

      <div className="flex-1 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest">Available Pickup Tasks</h1>
          <p className="text-xs text-stone-600">
            Unexpired food pickups awaiting volunteer runners.
          </p>
        </div>

        {loading ? (
          <LoadingSpinner label="Checking open pickup missions..." />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No open pickup tasks right now"
            description="When NGOs claim batches or coordinators approve Community Routes, tasks appear here."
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
                      {task.distanceKm > 0 && (
                        <span className="text-xs font-semibold text-stone-500">
                          ~{task.distanceKm} km
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 text-lg font-bold text-forest">
                      {task.donation?.foodName}
                    </h2>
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
                        Instructions: {task.donation.pickupInstructions}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="font-bold uppercase tracking-wider text-harvest-dark">
                      Deliver To ({task.destinationType === 'ngo' ? 'NGO' : 'Community Area'})
                    </p>
                    <p className="mt-1 font-semibold text-stone-800">{task.dropoffName}</p>
                    <p className="text-stone-600">{task.dropoffAddress}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAccept(task._id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-xs font-bold text-white hover:bg-forest-light"
                >
                  <Navigation className="h-4 w-4" />
                  Accept Pickup Task
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
