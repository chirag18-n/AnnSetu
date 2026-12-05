import { useEffect, useState } from 'react';
import { Clock, Compass, ImagePlus, MapPin, PlusCircle, Sparkles, Utensils } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';

function toLocalDateTimeInput(offsetHours = 0) {
  const date = new Date(Date.now() + offsetHours * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

const INITIAL_FORM = () => ({
  foodName: '',
  description: '',
  category: 'cooked_meals',
  quantity: '',
  unit: 'kg',
  mealPackets: '',
  eventType: 'restaurant_daily',
  preparationTime: toLocalDateTimeInput(-1),
  expiryTime: toLocalDateTimeInput(5),
  pickupLocation: '',
  pickupLandmark: '',
  pickupCity: 'New Delhi',
  pickupInstructions: '',
  allergens: '',
  foodImageUrl: '',
});

export function DonorDashboard() {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadDonations = () => {
    setLoading(true);
    api
      .get('/donations?mine=true')
      .then((res) => setDonations(res.data.donations || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDonations();
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const applySamplePreset = () => {
    setForm({
      foodName: 'Paneer Makhani, Jeera Rice & Roti Packs',
      description:
        'Hygienically packed untouched buffet surplus from evening banquet. Stored at safe serving temperature.',
      category: 'cooked_meals',
      quantity: '32',
      unit: 'kg',
      mealPackets: '110',
      eventType: user?.donorType === 'wedding_event' ? 'wedding' : 'hotel_buffet',
      preparationTime: toLocalDateTimeInput(-1.5),
      expiryTime: toLocalDateTimeInput(5.5),
      pickupLocation: user?.address || '14 Janpath Road, Connaught Place',
      pickupLandmark: 'Service Gate 2',
      pickupCity: user?.city || 'New Delhi',
      pickupInstructions: 'Call duty manager 10 mins prior to arrival.',
      allergens: 'Dairy, Gluten',
      foodImageUrl:
        'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (val !== '') payload.append(key, val);
      });
      if (imageFile) {
        payload.append('foodImage', imageFile);
      }

      await api.post('/donations', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFeedback({
        type: 'success',
        message: 'Surplus food donation listed! Nearby NGOs can now claim or route it.',
      });
      setForm(INITIAL_FORM());
      setImageFile(null);
      loadDonations();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEscalateCommunity = async (donationId) => {
    try {
      await api.post(`/donations/${donationId}/escalate-community`, {
        note: 'Donor escalated for Community Route due to urgent expiry window.',
      });
      loadDonations();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err) });
    }
  };

  const totalPackets = donations.reduce((acc, d) => acc + (d.mealPackets || 0), 0);
  const deliveredCount = donations.filter((d) => d.status === 'delivered').length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-forest p-6 text-white shadow-card sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-harvest px-3 py-0.5 text-xs font-bold uppercase text-forest">
              Donor Console
            </span>
            <StatusBadge status={user?.verificationStatus} />
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold">
            {user?.organizationName || user?.name}
          </h1>
          <p className="mt-1 text-sm text-cream/85">
            List surplus edible food safely and track every batch through NGO or Community delivery.
          </p>
        </div>

        <div className="flex gap-4">
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-cream/75">Listings</p>
            <p className="font-display text-2xl font-bold text-white">{donations.length}</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-cream/75">Meal Packets</p>
            <p className="font-display text-2xl font-bold text-harvest">{totalPackets}</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-5 py-3 text-center">
            <p className="text-xs text-cream/75">Delivered</p>
            <p className="font-display text-2xl font-bold text-white">{deliveredCount}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Create Donation Form */}
        <section className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-forest" />
              <h2 className="font-display text-2xl font-bold text-forest">
                Create Food Donation
              </h2>
            </div>
            <button
              type="button"
              onClick={applySamplePreset}
              className="inline-flex items-center gap-1.5 rounded-xl bg-harvest/20 px-3 py-1.5 text-xs font-bold text-[#7A4B06] hover:bg-harvest/30"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Quick-Fill Sample
            </button>
          </div>

          {feedback.message && (
            <div
              className={`mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${
                feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-forest'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {feedback.message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                Food Name *
              </label>
              <input
                name="foodName"
                required
                value={form.foodName}
                onChange={handleChange}
                placeholder="e.g. Vegetable Biryani & Dal Tadka Trays"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                Description *
              </label>
              <textarea
                name="description"
                required
                rows={2}
                value={form.description}
                onChange={handleChange}
                placeholder="Packaging condition, temperature, vegetarian/non-veg notes..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Category *
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
                >
                  <option value="cooked_meals">Cooked Meals</option>
                  <option value="packaged_food">Packaged Food</option>
                  <option value="bakery_dairy">Bakery & Dairy</option>
                  <option value="fruits_vegetables">Fruits & Vegetables</option>
                  <option value="beverages">Beverages</option>
                  <option value="mixed_surplus">Mixed Surplus</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Event Type *
                </label>
                <select
                  name="eventType"
                  value={form.eventType}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
                >
                  <option value="restaurant_daily">Restaurant Daily Surplus</option>
                  <option value="hotel_buffet">Hotel Buffet</option>
                  <option value="wedding">Wedding / Reception</option>
                  <option value="corporate_event">Corporate Event</option>
                  <option value="community_feast">Community Feast</option>
                  <option value="household">Household / Individual</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Quantity *
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  name="quantity"
                  required
                  value={form.quantity}
                  onChange={handleChange}
                  placeholder="25"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Unit *
                </label>
                <select
                  name="unit"
                  value={form.unit}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
                >
                  <option value="kg">kg</option>
                  <option value="trays">trays</option>
                  <option value="boxes">boxes</option>
                  <option value="plates">plates</option>
                  <option value="packets">packets</option>
                  <option value="liters">liters</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Meal Packets *
                </label>
                <input
                  type="number"
                  min="1"
                  name="mealPackets"
                  required
                  value={form.mealPackets}
                  onChange={handleChange}
                  placeholder="100"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Preparation Time *
                </label>
                <input
                  type="datetime-local"
                  name="preparationTime"
                  required
                  value={form.preparationTime}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Expiry Time *
                </label>
                <input
                  type="datetime-local"
                  name="expiryTime"
                  required
                  value={form.expiryTime}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Pickup Location *
                </label>
                <input
                  name="pickupLocation"
                  required
                  value={form.pickupLocation}
                  onChange={handleChange}
                  placeholder="Street address / venue"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Pickup City *
                </label>
                <input
                  name="pickupCity"
                  required
                  value={form.pickupCity}
                  onChange={handleChange}
                  placeholder="New Delhi"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Pickup Instructions
                </label>
                <input
                  name="pickupInstructions"
                  value={form.pickupInstructions}
                  onChange={handleChange}
                  placeholder="Gate number, contact person"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Allergens (comma-separated)
                </label>
                <input
                  name="allergens"
                  value={form.allergens}
                  onChange={handleChange}
                  placeholder="Dairy, Nuts, Gluten"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Food Image File
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-forest/30 bg-cream/50 px-3 py-2 text-xs font-semibold text-forest hover:bg-cream">
                  <ImagePlus className="h-4 w-4 shrink-0" />
                  <span className="truncate">{imageFile ? imageFile.name : 'Upload photo (optional)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Or Food Image URL
                </label>
                <input
                  name="foodImageUrl"
                  value={form.foodImageUrl}
                  onChange={handleChange}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-forest-light disabled:opacity-60"
            >
              {submitting ? 'Publishing Donation...' : 'Publish Surplus Food Donation'}
            </button>
          </form>
        </section>

        {/* Donor's Active & Past Donations */}
        <section className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-forest">My Food Listings</h2>
            <span className="text-xs font-semibold text-stone-500">Live workflow tracker</span>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-stone-500 shadow-card">
              Loading your donations...
            </div>
          ) : donations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-8 text-center">
              <Utensils className="mx-auto h-8 w-8 text-forest/40" />
              <p className="mt-2 text-sm font-semibold text-forest">No donations listed yet</p>
              <p className="mt-1 text-xs text-stone-500">
                Use the form or Quick-Fill Sample button to publish surplus meals.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {donations.map((d) => (
                <article
                  key={d._id}
                  className="overflow-hidden rounded-2xl border border-forest/15 bg-white shadow-card"
                >
                  <div className="flex flex-col sm:flex-row">
                    {d.foodImage?.url && (
                      <img
                        src={d.foodImage.url}
                        alt={d.foodName}
                        className="h-40 w-full object-cover sm:h-auto sm:w-40"
                      />
                    )}
                    <div className="flex-1 p-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-bold text-forest">{d.foodName}</h3>
                          <p className="text-xs text-stone-500">
                            {d.mealPackets} meal packets • {d.quantity} {d.unit} •{' '}
                            {d.eventType.replace(/_/g, ' ')}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge status={d.status} />
                          {d.routeType !== 'unassigned' && <StatusBadge status={d.routeType} />}
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-stone-600">{d.description}</p>

                      <div className="flex flex-wrap gap-4 text-xs text-stone-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-forest" />
                          {d.pickupLocation?.address}, {d.pickupCity}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-harvest-dark" />
                          Expires: {new Date(d.expiryTime).toLocaleString()}
                        </span>
                      </div>

                      {d.claimedByNgo && (
                        <p className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-forest">
                          Claimed by NGO: {d.claimedByNgo.organizationName}
                        </p>
                      )}
                      {d.approvedCommunityArea && (
                        <p className="rounded-lg bg-harvest/15 px-3 py-1.5 text-xs font-semibold text-[#7A4B06]">
                          Community Route: {d.approvedCommunityArea.name} ({d.approvedCommunityArea.city})
                        </p>
                      )}

                      {d.status === 'available' && (
                        <button
                          type="button"
                          onClick={() => handleEscalateCommunity(d._id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-harvest bg-harvest/15 px-3 py-1.5 text-xs font-bold text-[#7A4B06] hover:bg-harvest/25"
                        >
                          <Compass className="h-3.5 w-3.5" />
                          No NGO Responding? Suggest Community Route
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
