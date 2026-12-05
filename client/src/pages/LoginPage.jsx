import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LockKeyhole, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';
import { getDashboardPath } from '../components/Navbar';

const DEMO_ACCOUNTS = [
  { label: 'Donor 1 (Hotel)', email: 'donor1@annsetu.demo', password: 'Password123!', badge: 'Donor' },
  { label: 'NGO 1 (Bhopal)', email: 'ngo1@annsetu.demo', password: 'Password123!', badge: 'NGO' },
  { label: 'Volunteer 1', email: 'volunteer1@annsetu.demo', password: 'Password123!', badge: 'Volunteer' },
  {
    label: 'Coordinator',
    email: 'coordinator@annsetu.demo',
    password: 'Password123!',
    badge: 'Coordinator',
  },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      navigate(getDashboardPath(user.role), { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const signed = await login(email, password);
      showToast(`Signed in as ${signed.organizationName || signed.name}`, 'success');
      navigate(getDashboardPath(signed.role));
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (acc) => {
    setError('');
    setSubmitting(true);
    try {
      const signed = await login(acc.email, acc.password);
      showToast(`Signed in to demo ${acc.label}`, 'success');
      navigate(getDashboardPath(signed.role));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Demo account unavailable. Ensure database is seeded.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card sm:p-8 lg:col-span-7">
          <h1 className="font-display text-3xl font-bold text-forest">Sign In to AnnSetu</h1>
          <p className="mt-1 text-sm text-stone-600">
            Access your Donor, NGO, Volunteer, or Coordinator workspace.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.org"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                Password *
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-forest-light disabled:opacity-60"
            >
              <LockKeyhole className="h-4 w-4" />
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-stone-600">
            New to AnnSetu?{' '}
            <Link to="/register" className="font-bold text-forest hover:text-harvest-dark">
              Create a Donor, NGO, or Volunteer account
            </Link>
          </p>
        </div>

        <div className="rounded-3xl border border-forest/15 bg-forest p-6 text-white shadow-card lg:col-span-5">
          <div className="flex items-center gap-2 text-harvest-light">
            <Sparkles className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Demonstration Accounts
            </span>
          </div>
          <h2 className="mt-2 font-display text-2xl font-bold">Quick Demo Sign-In</h2>
          <p className="mt-1.5 text-xs text-cream/85">
            Seeded demonstration credentials (password:{' '}
            <code className="rounded bg-white/15 px-1.5 py-0.5">Password123!</code>).
          </p>
          <div className="mt-5 space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => handleDemoLogin(acc)}
                className="flex w-full items-center justify-between rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-left transition hover:bg-white/20 disabled:opacity-60"
              >
                <div>
                  <p className="text-sm font-bold text-white">{acc.label}</p>
                  <p className="text-xs text-cream/80">{acc.email}</p>
                </div>
                <span className="rounded-full bg-harvest px-2.5 py-1 text-[11px] font-bold text-forest">
                  {acc.badge}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
