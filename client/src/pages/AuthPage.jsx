import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LockKeyhole, ShieldAlert, Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';
import { getDashboardPath } from '../components/Navbar';

const DEMO_ACCOUNTS = [
  {
    label: 'Donor (Hotel)',
    email: 'donor@annsetu.org',
    password: 'Password123!',
    badge: 'Restaurant / Hotel',
  },
  {
    label: 'Partner NGO',
    email: 'ngo@annsetu.org',
    password: 'Password123!',
    badge: 'Asha Foundation',
  },
  {
    label: 'Volunteer',
    email: 'volunteer@annsetu.org',
    password: 'Password123!',
    badge: 'Pickup Runner',
  },
  {
    label: 'Coordinator',
    email: 'coordinator@annsetu.org',
    password: 'Password123!',
    badge: 'Community Route Lead',
  },
];

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const initialRole = ['donor', 'ngo', 'volunteer'].includes(searchParams.get('role'))
    ? searchParams.get('role')
    : 'donor';

  const { user, login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState(initialRole);
  const [donorType, setDonorType] = useState('restaurant_hotel');
  const [form, setForm] = useState({
    name: '',
    organizationName: '',
    email: '',
    phone: '',
    address: '',
    city: 'New Delhi',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      navigate(getDashboardPath(user.role), { replace: true });
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let signedUser;
      if (mode === 'login') {
        signedUser = await login(form.email, form.password);
      } else {
        const payload = {
          role,
          email: form.email,
          phone: form.phone,
          address: form.address,
          city: form.city,
          password: form.password,
        };
        if (role === 'donor') {
          payload.name = form.name;
          payload.donorType = donorType;
          if (form.organizationName) payload.organizationName = form.organizationName;
        } else if (role === 'ngo') {
          payload.organizationName = form.organizationName;
          if (form.name) payload.name = form.name;
        } else {
          payload.name = form.name;
        }
        signedUser = await register(payload);
      }
      navigate(getDashboardPath(signedUser.role));
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (account) => {
    setError('');
    setSubmitting(true);
    try {
      const signedUser = await login(account.email, account.password);
      navigate(getDashboardPath(signedUser.role));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Demo account unavailable. Make sure database is seeded.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Form Card */}
        <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card sm:p-8 lg:col-span-7">
          <div className="flex rounded-xl bg-cream p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition ${
                mode === 'login' ? 'bg-forest text-white shadow-sm' : 'text-forest/70 hover:text-forest'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition ${
                mode === 'register'
                  ? 'bg-forest text-white shadow-sm'
                  : 'text-forest/70 hover:text-forest'
              }`}
            >
              Create Account
            </button>
          </div>

          <h1 className="mt-6 font-display text-2xl font-bold text-forest sm:text-3xl">
            {mode === 'login' ? 'Welcome back to AnnSetu' : 'Join the Zero-Waste Movement'}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            {mode === 'login'
              ? 'Sign in to coordinate surplus food rescues and community deliveries.'
              : 'Select your role to register cleanly without submitting raw government ID documents.'}
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-forest">
                    I am registering as
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { id: 'donor', label: 'Donor' },
                      { id: 'ngo', label: 'NGO' },
                      { id: 'volunteer', label: 'Volunteer' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRole(opt.id)}
                        className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                          role === opt.id
                            ? 'border-forest bg-forest text-white'
                            : 'border-stone-200 bg-cream/50 text-forest hover:border-forest/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {role === 'donor' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                      Donor Type *
                    </label>
                    <select
                      value={donorType}
                      onChange={(e) => setDonorType(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                    >
                      <option value="restaurant_hotel">Restaurant / Hotel</option>
                      <option value="wedding_event">Wedding / Party / Event Organizer</option>
                      <option value="local_individual">Local Individual</option>
                    </select>
                  </div>
                )}

                {role !== 'ngo' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                      {role === 'donor' ? 'Contact / Donor Name *' : 'Full Name *'}
                    </label>
                    <input
                      name="name"
                      required
                      value={form.name}
                      onChange={handleChange}
                      placeholder={role === 'donor' ? 'e.g. Rajesh Malhotra' : 'e.g. Arjun Nair'}
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                    />
                  </div>
                )}

                {(role === 'ngo' || (role === 'donor' && donorType !== 'local_individual')) && (
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                      {role === 'ngo' ? 'Organization Name *' : 'Restaurant / Hotel / Venue Name *'}
                    </label>
                    <input
                      name="organizationName"
                      required
                      value={form.organizationName}
                      onChange={handleChange}
                      placeholder={
                        role === 'ngo' ? 'e.g. Asha Annadaan Foundation' : 'e.g. Saffron Courtyard Hotel'
                      }
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                Email Address *
              </label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.org"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            {mode === 'register' && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                      Phone Number *
                    </label>
                    <input
                      name="phone"
                      required
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+91 98110 12345"
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                      City *
                    </label>
                    <input
                      name="city"
                      required
                      value={form.city}
                      onChange={handleChange}
                      placeholder="New Delhi"
                      className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                    Address *
                  </label>
                  <input
                    name="address"
                    required
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Street, locality, landmark"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-600">
                Password *
              </label>
              <input
                type="password"
                name="password"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-forest-light disabled:opacity-60"
            >
              {mode === 'login' ? (
                <>
                  <LockKeyhole className="h-4 w-4" />
                  {submitting ? 'Signing in...' : 'Sign In'}
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  {submitting ? 'Creating account...' : `Register as ${role.toUpperCase()}`}
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right: Quick Demo Launch & Verification Info */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl border border-forest/15 bg-forest p-6 text-white shadow-card">
            <div className="flex items-center gap-2 text-harvest-light">
              <Sparkles className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">
                1-Click Hackathon Demo Access
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold">Explore Any Role Instantly</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-cream/85">
              Test the complete NGO Route and Community Route workflows using seeded accounts
              (Password: <code className="rounded bg-white/15 px-1.5 py-0.5">Password123!</code>).
            </p>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoLogin(acc)}
                  className="flex items-center justify-between rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-left transition hover:bg-white/20 disabled:opacity-60"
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

          <div className="rounded-2xl border border-harvest/40 bg-white p-5 shadow-card">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-harvest-dark" />
              <div>
                <h3 className="text-sm font-bold text-forest">Privacy-First Verification</h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                  AnnSetu uses role-based <code className="font-semibold">verificationStatus</code>{' '}
                  (<span className="font-semibold">pending</span>,{' '}
                  <span className="font-semibold">verified</span>,{' '}
                  <span className="font-semibold">rejected</span>) reviewed by authorized city
                  coordinators. No raw government ID numbers or ID photographs are collected.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
