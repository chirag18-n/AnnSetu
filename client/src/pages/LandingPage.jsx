import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  HeartHandshake,
  ShieldCheck,
  ThermometerSun,
  Truck,
  Utensils,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getDashboardPath } from '../components/Navbar';
import { ImpactCounter } from '../components/ImpactCounter';
import { StatusBadge } from '../components/StatusBadge';

const DEMO_FALLBACK_STATS = {
  totalMealsRescued: 240,
  activeMealPackets: 355,
  totalNgos: 2,
  totalCommunityAreas: 4,
};

export function LandingPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [isDemoFallback, setIsDemoFallback] = useState(false);

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then((res) => {
        if (res.data?.stats) {
          setStats(res.data.stats);
          setIsDemoFallback(false);
        } else {
          setStats(DEMO_FALLBACK_STATS);
          setIsDemoFallback(true);
        }
      })
      .catch(() => {
        setStats(DEMO_FALLBACK_STATS);
        setIsDemoFallback(true);
      });
  }, []);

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
              AnnSetu connects surplus edible food from restaurants, hotels, weddings, and local
              households with verified NGOs, volunteer runners, and underserved community shelters.
              An independent civic-tech initiative inspired by community-led zero-hunger models.
            </p>

            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link
                to={user ? getDashboardPath(user.role) : '/register?role=donor'}
                className="inline-flex items-center gap-2 rounded-xl bg-harvest px-6 py-3.5 text-sm font-bold text-forest shadow-md transition hover:bg-harvest-light"
              >
                {user ? 'Open My Dashboard' : 'Donate Food'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register?role=volunteer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Truck className="h-4 w-4 text-harvest" />
                Become a Volunteer
              </Link>
              <Link
                to="/community"
                className="inline-flex items-center gap-2 rounded-xl border border-harvest/40 px-5 py-3.5 text-sm font-semibold text-harvest-light transition hover:bg-harvest/10"
              >
                Community Distribution
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <ImpactCounter
              stats={stats || DEMO_FALLBACK_STATS}
              isDemoFallback={isDemoFallback}
            />
          </div>
        </div>
      </section>

      {/* How AnnSetu Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-harvest-dark">
            How AnnSetu Works
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-forest sm:text-4xl">
            Two Coordinated Routes. Zero Unverified Redirections.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-stone-700 sm:text-base">
            Every edible batch passes through strict expiry verification and either an NGO claim
            or an authorized coordinator-approved Community Route.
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
              Donor → NGO → Volunteer → Delivery
            </h3>
            <ol className="mt-5 space-y-3.5 text-sm text-stone-700">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">
                  1
                </span>
                <span>
                  <strong>Donor posts surplus:</strong> Specifies meal packets, prep/expiry window,
                  allergens, and pickup instructions.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">
                  2
                </span>
                <span>
                  <strong>NGO claims atomically:</strong> Claiming reserves the batch exclusively
                  and creates an open Volunteer pickup mission.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">
                  3
                </span>
                <span>
                  <strong>Volunteer collects & delivers:</strong> Confirms collection and final
                  delivery with packet verification.
                </span>
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-harvest/40 bg-white p-7 shadow-card">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-xl bg-harvest/15 px-3 py-1.5 text-xs font-bold text-[#7A4B06]">
                <Compass className="h-4 w-4" />
                COMMUNITY DISTRIBUTION
              </span>
              <StatusBadge status="community_route" />
            </div>
            <h3 className="mt-4 font-display text-2xl font-bold text-forest">
              Authorized Community Route Fallback
            </h3>
            <ol className="mt-5 space-y-3.5 text-sm text-stone-700">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-harvest text-xs font-bold text-forest">
                  1
                </span>
                <span>
                  <strong>NGOs unavailable or decline:</strong> AnnSetu suggests nearby
                  underserved Community Areas ranked by distance and need.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-harvest text-xs font-bold text-forest">
                  2
                </span>
                <span>
                  <strong>Authorized approval required:</strong> Food is never automatically
                  redirected — an authorized coordinator explicitly approves the destination zone.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-harvest text-xs font-bold text-forest">
                  3
                </span>
                <span>
                  <strong>Volunteer delivers directly:</strong> Meals reach local shelter points
                  of contact before expiry.
                </span>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* Donor, NGO, Volunteer Cards */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-card">
            <Utensils className="h-8 w-8 text-harvest-dark" />
            <h3 className="mt-4 text-lg font-bold text-forest">For Donors</h3>
            <p className="mt-2 text-sm text-stone-600">
              Restaurants, hotels, wedding & event organizers, or local individuals can share
              surplus meals with zero waste.
            </p>
            <Link
              to="/register?role=donor"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:text-harvest-dark"
            >
              Register as Donor <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-card">
            <ShieldCheck className="h-8 w-8 text-forest" />
            <h3 className="mt-4 text-lg font-bold text-forest">For NGOs</h3>
            <p className="mt-2 text-sm text-stone-600">
              Claim fresh meals atomically, assign volunteers, or decline with clear reasons so
              coordinators can route safely.
            </p>
            <Link
              to="/register?role=ngo"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:text-harvest-dark"
            >
              Register Organization <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-forest/10 bg-white p-6 shadow-card">
            <Truck className="h-8 w-8 text-harvest-dark" />
            <h3 className="mt-4 text-lg font-bold text-forest">For Volunteers</h3>
            <p className="mt-2 text-sm text-stone-600">
              Accept open pickup tasks, collect surplus food from donors, and confirm safe delivery
              to NGOs or community hubs.
            </p>
            <Link
              to="/register?role=volunteer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:text-harvest-dark"
            >
              Become a Volunteer <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Food Safety Awareness */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-forest/15 bg-white p-7 shadow-card sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-harvest-dark">
                Food Safety & Trust Standards
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-forest sm:text-3xl">
                Safety-First Surplus Redistribution
              </h2>
            </div>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 rounded-xl bg-cream px-4 py-2 text-xs font-bold text-forest hover:bg-cream-dark"
            >
              Read Full Guidelines <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            <div className="rounded-2xl bg-cream/60 p-5">
              <ThermometerSun className="h-6 w-6 text-forest" />
              <h3 className="mt-3 text-sm font-bold text-forest">Strict Expiry Enforcement</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                Every listing tracks preparation and expiry timestamps. Expired batches are
                automatically blocked from NGO claims, community routing, and volunteer pickups.
              </p>
            </div>
            <div className="rounded-2xl bg-cream/60 p-5">
              <AlertTriangle className="h-6 w-6 text-harvest-dark" />
              <h3 className="mt-3 text-sm font-bold text-forest">Allergen Transparency</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                Donors declare common allergens (dairy, nuts, gluten) and handling instructions
                before volunteers collect meals.
              </p>
            </div>
            <div className="rounded-2xl bg-cream/60 p-5">
              <CheckCircle2 className="h-6 w-6 text-forest" />
              <h3 className="mt-3 text-sm font-bold text-forest">Privacy-Respecting Verification</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                Accounts use coordinator-reviewed <code>verificationStatus</code> without collecting
                government ID numbers or raw identity documents.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
