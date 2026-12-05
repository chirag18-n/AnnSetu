import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Truck } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Sidebar } from '../components/Sidebar';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export function VolunteerDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [available, setAvailable] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/tasks/available'), api.get('/tasks/mine')])
      .then(([availRes, mineRes]) => {
        setAvailable(availRes.data.tasks || []);
        setMyTasks(mineRes.data.tasks || []);
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const completedCount = myTasks.filter((t) => t.status === 'delivered').length;
  const activeCount = myTasks.filter((t) => ['accepted', 'collected'].includes(t.status)).length;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <Sidebar />

      <div className="flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-forest p-6 text-white shadow-card">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-harvest px-3 py-0.5 text-xs font-bold uppercase text-forest">
                Volunteer Dashboard
              </span>
              <StatusBadge status={user?.verificationStatus} />
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold">{user?.name}</h1>
            <p className="mt-1 text-xs text-cream/85">
              Accept open pickup missions and update collection and delivery status in real time.
            </p>
          </div>
          <Link
            to="/volunteer/available"
            className="inline-flex items-center gap-2 rounded-xl bg-harvest px-4 py-2.5 text-sm font-bold text-forest hover:bg-harvest-light"
          >
            <Truck className="h-4 w-4" />
            Available Pickup Tasks
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase text-stone-500">Open Missions</p>
            <p className="mt-1 font-display text-3xl font-bold text-harvest-dark">
              {available.length}
            </p>
          </div>
          <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase text-stone-500">In Progress</p>
            <p className="mt-1 font-display text-3xl font-bold text-forest">{activeCount}</p>
          </div>
          <div className="rounded-2xl border border-forest/10 bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase text-stone-500">Completed Deliveries</p>
            <p className="mt-1 font-display text-3xl font-bold text-forest">{completedCount}</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-forest">My Recent Tasks</h2>
          <Link
            to="/volunteer/tasks"
            className="text-xs font-bold text-forest hover:text-harvest-dark"
          >
            Manage My Pickup Tasks →
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading volunteer tasks..." />
        ) : myTasks.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No assigned tasks yet"
            description="Visit Available Pickup Tasks to accept your first food rescue run."
          />
        ) : (
          <div className="space-y-3">
            {myTasks.slice(0, 3).map((t) => (
              <div
                key={t._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/15 bg-white p-5 shadow-card"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={t.routeType} />
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="mt-2 text-base font-bold text-forest">{t.donation?.foodName}</p>
                  <p className="text-xs text-stone-600">
                    {t.pickupAddress} → {t.dropoffName} ({t.distanceKm} km)
                  </p>
                </div>
                <Link
                  to="/volunteer/tasks"
                  className="rounded-xl bg-cream px-3.5 py-2 text-xs font-bold text-forest hover:bg-cream-dark"
                >
                  Open Task
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
