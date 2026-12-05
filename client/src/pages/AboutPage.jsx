import { Link } from 'react-router-dom';
import { HeartHandshake, ShieldCheck, ThermometerSun, Users } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-forest p-8 text-white shadow-card sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-harvest/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-harvest-light">
          <HeartHandshake className="h-4 w-4" />
          About AnnSetu
        </span>
        <h1 className="mt-3 font-display text-4xl font-bold">
          No Food Wasted. No One Forgotten.
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-cream/90 sm:text-base">
          AnnSetu is an independent community-powered food redistribution platform built to connect
          edible surplus food from hospitality venues, weddings, events, and households with
          verified NGOs, volunteer runners, and underserved community zones. While inspired by the
          spirit of volunteer-driven zero-hunger efforts, AnnSetu is an independent hackathon
          project with no official affiliation with Robin Hood Army.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-forest/15 bg-white p-6 shadow-card">
          <ThermometerSun className="h-7 w-7 text-harvest-dark" />
          <h2 className="mt-3 font-display text-xl font-bold text-forest">Expiry & Safety Gates</h2>
          <p className="mt-2 text-xs leading-relaxed text-stone-600">
            Preparation and expiry times are required for every donation. The backend blocks claims,
            community approvals, and volunteer pickups on any expired batch.
          </p>
        </div>

        <div className="rounded-2xl border border-forest/15 bg-white p-6 shadow-card">
          <Users className="h-7 w-7 text-forest" />
          <h2 className="mt-3 font-display text-xl font-bold text-forest">
            Authorized Community Fallback
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-stone-600">
            When NGOs decline or lack capacity, nearby community distribution zones are ranked by
            geospatial distance and priority — and routed only after authorized coordinator approval.
          </p>
        </div>

        <div className="rounded-2xl border border-forest/15 bg-white p-6 shadow-card">
          <ShieldCheck className="h-7 w-7 text-harvest-dark" />
          <h2 className="mt-3 font-display text-xl font-bold text-forest">Privacy by Design</h2>
          <p className="mt-2 text-xs leading-relaxed text-stone-600">
            Partner verification uses <code>verificationStatus</code> without storing sensitive
            government ID numbers or photographs.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/register"
          className="rounded-xl bg-forest px-5 py-3 text-sm font-bold text-white hover:bg-forest-light"
        >
          Join AnnSetu
        </Link>
        <Link
          to="/community"
          className="rounded-xl border border-forest/20 bg-white px-5 py-3 text-sm font-bold text-forest hover:bg-cream"
        >
          View Community Zones
        </Link>
      </div>
    </div>
  );
}
