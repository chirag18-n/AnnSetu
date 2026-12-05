import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Truck,
  Utensils,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../components/Navbar';
import { MapExplorer } from '../components/MapExplorer';
import { StatusBadge } from '../components/StatusBadge';

export function LandingPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    api
      .get('/dashboard/overview')
      .then((res) => setOverview(res.data))
      .catch(() => {});
  }, []);

  const stats = overview?.stats || {
    totalMealsRescued: 240,
    activeMealPackets: 355,
    totalNgos: 2,
    totalCommunityAreas: 4,
    totalVolunteers: 1,
    activeDonations: 3,
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-forest text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 25%, #E9A23B 0%, transparent 45%), radial-gradient(circle at 85% 75%, #F5F1E6 0%, transparent 40%)',
          }}
        />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-harvest/40 bg-harvest/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-harvest-light">
              <HeartHandshake className="h-3.5 w-3.5" />
              Community-Powered Zero-Waste Food Bridge
            </span>

            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              No Food Wasted. <span className="text-harvest">No One Forgotten.</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-cream/90 sm:text-lg">
              AnnSetu bridges surplus edible food from restaurants, hotels, weddings, and homes
              directly to verified NGOs, volunteer runners, and underserved community shelters —
              ensuring zero meals spoil even when traditional NGO capacity is full.
            </p>

            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link
                to={user ? getDashboardPath(user.role) : '/auth?mode=register&role=donor'}
                className="inline-flex items-center gap-2 rounded-xl bg-harvest px-6 py-3.5 text-sm font-bold text-forest shadow-md transition hover:bg-harvest-light"
              >
                {user ? 'Open My Dashboard' : 'Donate Surplus Food'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <MapPin className="h-4 w-4 text-harvest" />
                Explore Live Food Map
              </Link>
              {!user && (
                <Link
                  to="/auth?mode=register&role=volunteer"
                  className="inline-flex items-center gap-2 rounded-xl border border-harvest/40 px-5 py-3.5 text-sm font-semibold text-harvest-light transition hover:bg-harvest/10"
                >
                  Join as NGO or Volunteer
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-wider text-harvest-light">
                Meals Rescued
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-white">
                {stats.totalMealsRescued.toLocaleString()}+
              </p>
              <p className="mt-1 text-xs text-cream/80">Delivered safely to communities</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-wider text-harvest-light">
                Active Packets
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-white">
                {stats.activeMealPackets.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-cream/80">Ready for pickup & routing</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-wider text-harvest-light">
                Partner NGOs
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-white">{stats.totalNgos}</p>
              <p className="mt-1 text-xs text-cream/80">Verified food rescue partners</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-wider text-harvest-light">
                Community Zones
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-white">
                {stats.totalCommunityAreas}
              </p>
              <p className="mt-1 text-xs text-cream/80">Pre-mapped underserved hubs</p>
            </div>
          </div>
        </div>
      </section>

      {/* Dual Route Architecture Showcase */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-harvest-dark">
            Zero-Stranded Surplus Architecture
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-forest sm:text-4xl">
            Two Coordinated Routes. One Safety Net.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-stone-700 sm:text-base">
            Inspired by community-led Robin Hood Army drives, AnnSetu never lets edible food expire
            simply because an NGO is full or offline.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-forest/15 bg-white p-7 shadow-card">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-forest">
                <Building2 className="h-4 w-4" />
                NGO ROUTE
              </span>
              <StatusBadge status="ngo_route" />
            </div>
            <h3 className="mt-4 font-display text-2xl font-bold text-forest">
              Direct NGO Claim & Dispatch
            </h3>
            <ol className="mt-5 space-y-3.5 text-sm text-stone-700">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">
                  1
                </span>
                <span>
                  <strong>Donor Lists Surplus:</strong> Restaurant, wedding, or household posts
                  meal packets, prep/expiry window, allergens, and pickup point.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">
                  2
                </span>
                <span>
                  <strong>NGO Claims Donation:</strong> Verified NGO reviews availability and
                  claims the batch, generating an open pickup mission.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">
                  3
                </span>
                <span>
                  <strong>Volunteer Collects & Delivers:</strong> Volunteer accepts the task, marks
                  collected at donor site, and completes delivery to the NGO.
                </span>
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-harvest/40 bg-white p-7 shadow-card">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-xl bg-harvest/15 px-3 py-1.5 text-xs font-bold text-[#7A4B06]">
                <Compass className="h-4 w-4" />
                COMMUNITY ROUTE
              </span>
              <StatusBadge status="community_route" />
            </div>
            <h3 className="mt-4 font-display text-2xl font-bold text-forest">
              Smart Community Area Fallback
            </h3>
            <ol className="mt-5 space-y-3.5 text-sm text-stone-700">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-harvest text-xs font-bold text-forest">
                  1
                </span>
                <span>
                  <strong>NGOs Decline or Unavailable:</strong> If NGOs decline or lack capacity,
                  AnnSetu automatically ranks nearby underserved Community Areas by distance & need.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-harvest text-xs font-bold text-forest">
                  2
                </span>
                <span>
                  <strong>Coordinator Approves Zone:</strong> Authorized coordinator confirms the
                  best community distribution hub and local point of contact.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-harvest text-xs font-bold text-forest">
                  3
                </span>
                <span>
                  <strong>Direct Community Distribution:</strong> Volunteer runners collect and
                  deliver warm meals straight to families & shelters.
                </span>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* Role Cards */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-card">
            <Utensils className="h-8 w-8 text-harvest-dark" />
            <h3 className="mt-4 text-lg font-bold text-forest">For Food Donors</h3>
            <p className="mt-2 text-sm text-stone-600">
              Restaurants, hotels, wedding & event planners, or local individuals can list surplus
              meals in under 60 seconds with allergen & expiry safety.
            </p>
            <Link
              to="/auth?mode=register&role=donor"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:text-harvest-dark"
            >
              Register as Donor <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-card">
            <ShieldCheck className="h-8 w-8 text-forest" />
            <h3 className="mt-4 text-lg font-bold text-forest">For Partner NGOs</h3>
            <p className="mt-2 text-sm text-stone-600">
              Browse verified nearby food batches, claim meals that fit your kitchen capacity, or
              decline cleanly to trigger Community Route matching.
            </p>
            <Link
              to="/auth?mode=register&role=ngo"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:text-harvest-dark"
            >
              Register Organization <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-card">
            <Truck className="h-8 w-8 text-harvest-dark" />
            <h3 className="mt-4 text-lg font-bold text-forest">For Volunteer Runners</h3>
            <p className="mt-2 text-sm text-stone-600">
              View live pickup missions on OpenStreetMap, accept tasks near you, and track
              collection through final meal handoff.
            </p>
            <Link
              to="/auth?mode=register&role=volunteer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:text-harvest-dark"
            >
              Join Volunteer Corps <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Live Map Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-harvest-dark">
              OpenStreetMap + React Leaflet
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-forest">
              Live City Redistribution Radar
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-stone-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-harvest" /> Surplus Food
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-forest" /> Partner NGOs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-amber-700" /> Community Zones
            </span>
            <Link
              to="/map"
              className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-1.5 text-xs font-bold text-white hover:bg-forest-light"
            >
              Full Map <CheckCircle2 className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <MapExplorer
          donations={overview?.mapData?.donations || []}
          ngos={overview?.mapData?.ngos || []}
          communityAreas={overview?.mapData?.communityAreas || []}
          height="420px"
        />
      </section>
    </div>
  );
}
