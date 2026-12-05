import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldAlert, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';
import { getDashboardPath } from '../components/Navbar';

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = ['donor', 'ngo', 'volunteer'].includes(searchParams.get('role'))
    ? searchParams.get('role')
    : 'donor';

  const { user, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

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

      const created = await register(payload);
      showToast('Account registered! Your verificationStatus is pending review.', 'success');
      navigate(getDashboardPath(created.role));
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card sm:p-8 lg:col-span-8">
          <h1 className="font-display text-3xl font-bold text-forest">Create AnnSetu Account</h1>
          <p className="mt-1 text-sm text-stone-600">
            Choose your role below to join the food redistribution network.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-forest">
                Register As *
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
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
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
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  {role === 'donor' ? 'Donor Name *' : 'Full Name *'}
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
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  {role === 'ngo' ? 'Organization Name *' : 'Restaurant / Hotel / Venue Name *'}
                </label>
                <input
                  name="organizationName"
                  required
                  value={form.organizationName}
                  onChange={handleChange}
                  placeholder={
                    role === 'ngo' ? 'e.g. Asha Annadaan Foundation' : 'e.g. Saffron Courtyard'
                  }
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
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

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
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
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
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
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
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

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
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
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-forest-light disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Creating Account...' : `Register as ${role.toUpperCase()}`}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-stone-600">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-forest hover:text-harvest-dark">
              Sign in here
            </Link>
          </p>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-harvest/40 bg-white p-5 shadow-card">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-harvest-dark" />
              <div>
                <h2 className="text-sm font-bold text-forest">No Govt ID Collection</h2>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                  AnnSetu protects user privacy by managing trust through{' '}
                  <code>verificationStatus</code> (<code>pending</code>, <code>verified</code>,{' '}
                  <code>rejected</code>) without collecting government ID numbers or ID images.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
