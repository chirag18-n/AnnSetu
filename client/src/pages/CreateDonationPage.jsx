import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, PlusCircle, Sparkles } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Sidebar } from '../components/Sidebar';

function toLocalDateTimeInput(offsetHours = 0) {
  const date = new Date(Date.now() + offsetHours * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function CreateDonationPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    foodName: '',
    description: '',
    category: 'cooked_meals',
    quantity: '',
    unit: 'kg',
    mealPackets: '',
    eventType: 'restaurant_daily',
    preparationTime: toLocalDateTimeInput(-1),
    expiryTime: toLocalDateTimeInput(5),
    pickupLocation: user?.address || '',
    pickupLandmark: '',
    pickupCity: user?.city || 'New Delhi',
    pickupInstructions: '',
    allergens: '',
    foodImageUrl: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const applySamplePreset = () => {
    setForm({
      foodName: 'Paneer Makhani, Jeera Rice & Roti Packs',
      description:
        'Hygienically packed untouched buffet surplus stored at safe serving temperature.',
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
    setError('');
    setSubmitting(true);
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
      showToast('Surplus food donation created successfully!', 'success');
      navigate('/donor/donations');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <Sidebar />

      <div className="flex-1">
        <div className="rounded-3xl border border-forest/15 bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl font-bold text-forest">Create Food Donation</h1>
              <p className="mt-1 text-xs text-stone-600">
                Provide accurate preparation, expiry, and allergen details for safe redistribution.
              </p>
            </div>
            <button
              type="button"
              onClick={applySamplePreset}
              className="inline-flex items-center gap-1.5 rounded-xl bg-harvest/20 px-3.5 py-2 text-xs font-bold text-[#7A4B06] hover:bg-harvest/30"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Fill Sample Surplus
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                rows={3}
                value={form.description}
                onChange={handleChange}
                placeholder="Condition, storage method, dietary notes..."
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Category *
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm"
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
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm"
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

            <div className="grid gap-4 sm:grid-cols-3">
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
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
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
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm"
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
                  Number of Meal Packets *
                </label>
                <input
                  type="number"
                  min="1"
                  name="mealPackets"
                  required
                  value={form.mealPackets}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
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
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Pickup Location *
                </label>
                <input
                  name="pickupLocation"
                  required
                  value={form.pickupLocation}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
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
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Pickup Instructions
                </label>
                <input
                  name="pickupInstructions"
                  value={form.pickupInstructions}
                  onChange={handleChange}
                  placeholder="Gate number, kitchen contact"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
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
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-600">
                  Upload Food Image
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-forest/30 bg-cream/50 px-3 py-2.5 text-xs font-semibold text-forest">
                  <ImagePlus className="h-4 w-4 shrink-0" />
                  <span className="truncate">{imageFile ? imageFile.name : 'Choose image file'}</span>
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
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-forest-light disabled:opacity-60"
            >
              <PlusCircle className="h-4 w-4" />
              {submitting ? 'Publishing...' : 'Publish Food Donation'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
