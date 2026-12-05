# AnnSetu Agent Integration Contract (`AGENT_INTEGRATION.md`)

This contract defines the exact integration interface between **Agent 1** (core backend, auth, workflows, dashboards) on branch `feature/core-app` and **OpenCode** (`AskRobin.jsx`, `CommunityMap.jsx`, `mapDemoData.js`).

> OpenCode's independent modules (`client/src/components/AskRobin.jsx`, `client/src/components/CommunityMap.jsx`, `client/src/components/mapDemoData.js`, and `OPENCODE_INTEGRATION.md`) remain unmodified. No duplicate map or chatbot components exist in the core application.

---

## 1. Frontend Directory Structure

```text
client/
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.js
├── vercel.json
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── index.css                       # Imports leaflet/dist/leaflet.css + Tailwind layers
    ├── api/
    │   └── client.js                   # Centralized Axios instance + JWT Bearer interceptor
    ├── context/
    │   ├── AuthContext.jsx             # Auth state, login, register, logout, refreshMe
    │   └── ToastContext.jsx            # Global toast notifications provider
    ├── components/
    │   ├── AskRobin.jsx                # [OpenCode] Independent FAQ chatbot
    │   ├── CommunityMap.jsx            # [OpenCode] Independent Leaflet community map
    │   ├── mapDemoData.js              # [OpenCode] Demo fallback markers
    │   ├── DonationCard.jsx
    │   ├── EmptyState.jsx
    │   ├── Footer.jsx
    │   ├── ImpactCounter.jsx
    │   ├── LoadingSpinner.jsx
    │   ├── Navbar.jsx
    │   ├── ProtectedRoute.jsx
    │   ├── RoleGuard.jsx
    │   ├── Sidebar.jsx
    │   └── StatusBadge.jsx
    └── pages/
        ├── LandingPage.jsx
        ├── LoginPage.jsx
        ├── RegisterPage.jsx
        ├── DonorDashboard.jsx
        ├── CreateDonationPage.jsx
        ├── MyDonationsPage.jsx
        ├── NgoDashboard.jsx
        ├── AvailableDonationsPage.jsx
        ├── NgoClaimsPage.jsx
        ├── VolunteerDashboard.jsx
        ├── AvailableTasksPage.jsx
        ├── MyTasksPage.jsx
        ├── CommunityDistributionPage.jsx
        ├── AboutPage.jsx
        └── NotFoundPage.jsx
```

---

## 2. Actual React & Dependency Versions

Verified from `client/package.json` and `client/node_modules`:

| Package | Installed / Declared Version |
|---|---|
| `react` | `18.3.1` (`^18.3.1`) |
| `react-dom` | `18.3.1` (`^18.3.1`) |
| `react-router-dom` | `^7.1.1` |
| `axios` | `^1.7.9` |
| `leaflet` | `1.9.4` (`^1.9.4`) |
| `react-leaflet` | `4.2.1` (`^4.2.1`) |
| `lucide-react` | `^0.469.0` |
| `tailwindcss` | `^3.4.17` |
| `vite` | `7.3.8` |

---

## 3. Route Names

| Route | Component | Auth / Role Guard |
|---|---|---|
| `/` | `LandingPage` | Public |
| `/login` | `LoginPage` | Public (redirects if authenticated) |
| `/register` | `RegisterPage` | Public (supports `?role=donor\|ngo\|volunteer`) |
| `/auth` | Redirect | Redirects to `/login` |
| `/about` | `AboutPage` | Public |
| `/community` | `CommunityDistributionPage` | Public read; Coordinator controls when `role === 'coordinator'` |
| `/donor` | `DonorDashboard` | `ProtectedRoute` (`donor`) |
| `/donor/create` | `CreateDonationPage` | `ProtectedRoute` (`donor`, `coordinator`) |
| `/donor/donations` | `MyDonationsPage` | `ProtectedRoute` (`donor`, `coordinator`) |
| `/ngo` | `NgoDashboard` | `ProtectedRoute` (`ngo`) |
| `/ngo/available` | `AvailableDonationsPage` | `ProtectedRoute` (`ngo`, `coordinator`) |
| `/ngo/claims` | `NgoClaimsPage` | `ProtectedRoute` (`ngo`, `coordinator`) |
| `/volunteer` | `VolunteerDashboard` | `ProtectedRoute` (`volunteer`) |
| `/volunteer/available` | `AvailableTasksPage` | `ProtectedRoute` (`volunteer`, `coordinator`) |
| `/volunteer/tasks` | `MyTasksPage` | `ProtectedRoute` (`volunteer`, `coordinator`) |
| `*` | `NotFoundPage` | Public |

---

## 4. Location & Community API Formats

All MongoDB GeoJSON coordinates are stored and returned in **`[longitude, latitude]`** order (`2dsphere` indexed).

### A) `GET /api/locations/ngos` (Public — no personal phone numbers exposed)
```json
{
  "ngos": [
    {
      "id": "67...",
      "_id": "67...",
      "name": "Bhopal Annakshetra Trust (Demo)",
      "organizationName": "Bhopal Annakshetra Trust (Demo)",
      "address": "Sector E-4, Arera Colony",
      "city": "Bhopal",
      "verificationStatus": "pending",
      "coordinates": [77.4312, 23.2156],
      "geoJson": { "type": "Point", "coordinates": [77.4312, 23.2156] }
    }
  ]
}
```

### B) `GET /api/locations/communities` (Public — no personal phone numbers exposed)
```json
{
  "communityAreas": [
    {
      "id": "67...",
      "_id": "67...",
      "name": "Habibganj Railway Station East Concourse (Illustrative)",
      "locality": "Rani Kamalapati Station East Approach Road, Bhopal, Bhopal",
      "city": "Bhopal",
      "address": "Rani Kamalapati Station East Approach Road, Bhopal",
      "landmark": "Public Passenger Concourse Gate 2",
      "estimatedBeneficiaries": 210,
      "priorityLevel": "high",
      "preferredFoodTypes": ["cooked_meals", "packaged_food"],
      "totalMealsReceived": 210,
      "coordinates": [77.4389, 23.2295],
      "geoJson": { "type": "Point", "coordinates": [77.4389, 23.2295] }
    }
  ]
}
```

### C) `GET /api/locations/nearby` (Public — commercial/event pickup points only)
Query: `?lng=77.4126&lat=23.2599&maxDistanceKm=25&type=all`
```json
{
  "ngos": [ "...ngo objects with distanceKm..." ],
  "communityAreas": [ "...community objects with distanceKm..." ],
  "donorPickups": [
    {
      "id": "67...",
      "donorName": "Bhopal Heritage Spice Hotel (Demo)",
      "foodName": "Dal Bafla, Kadhi & Steamed Rice Trays (Demo)",
      "quantity": "85 meal packets",
      "pickupLocation": "Plot 14, MP Nagar Zone II, Bhopal",
      "coordinates": [77.4344, 23.2332],
      "distanceKm": 3.71
    }
  ]
}
```
> Privacy guarantee: `donorPickups` excludes `local_individual` donors and omits private phone/email fields.

### D) Authorized Donor Pickup Data (Protected)
Authenticated NGOs/Coordinators fetch full donation pickup details via:
- `GET /api/donations?forNgo=true` (available batches)
- `GET /api/donations/:id/suggested-destinations` (ranked nearby NGOs & CommunityAreas)
- `POST /api/donations/:id/community-distribution` (Coordinator approves Community Area)
Authenticated Volunteers fetch assigned pickup coordinates via `GET /api/tasks/available` and `GET /api/tasks/mine`.

---

## 5. GeoJSON Coordinate Conversion

Backend APIs return `[longitude, latitude]` (`GeoJSON Point`). Leaflet expects `[latitude, longitude]`:

```js
export function toLeafletLatLng(coords) {
  const arr = Array.isArray(coords) ? coords : coords?.coordinates;
  if (!Array.isArray(arr) || arr.length < 2) return null;
  const [lng, lat] = arr.map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return [lat, lng];
}
```

---

## 6. Authentication Requirements

- JWT token stored in `localStorage.getItem('annsetu_token')` and attached automatically by `client/src/api/client.js` as `Authorization: Bearer <token>`.
- Public endpoints: `/api/health`, `/api/dashboard/stats`, `/api/locations/ngos`, `/api/locations/communities`, `/api/locations/nearby`, `/api/auth/login`, `/api/auth/register`.
- Protected endpoints: `/api/auth/me`, `/api/auth/users*`, `/api/donations*`, `/api/tasks*`, `POST /api/locations/communities`.

---

## 7. Exact Integration Instructions

### A) Mounting `AskRobin` Globally (`client/src/App.jsx`)
Mount inside `<BrowserRouter>` right below `<Footer />` so `useNavigate()` works across all routes:

```jsx
import { useNavigate } from 'react-router-dom';
import AskRobin from './components/AskRobin';

function AskRobinIntegration() {
  const navigate = useNavigate();

  return (
    <AskRobin
      onNavigate={(action) => {
        const target = action?.route || action?.href;
        if (target) navigate(target);
      }}
      quickActions={[
        { label: 'Donate Food', value: 'How can I donate surplus food?', route: '/donor/create' },
        { label: 'Available Donations', value: 'How do NGOs claim food?', route: '/ngo/available' },
        { label: 'Volunteer Tasks', value: 'How can volunteers pick up food?', route: '/volunteer/available' },
        { label: 'Community Zones', value: 'How does community distribution work?', route: '/community' },
      ]}
    />
  );
}
```

### B) Mounting `CommunityMap` on `/community` (`client/src/pages/CommunityDistributionPage.jsx`)
Mount `CommunityMap` in place of `#community-map-integration-slot`, connecting all 3 location feeds with loading, empty, and error handling:

```jsx
import { useEffect, useState } from 'react';
import CommunityMap from '../components/CommunityMap';
import { api, getApiErrorMessage } from '../api/client';
import { LoadingSpinner } from '../components/LoadingSpinner';

function CommunityMapConnected() {
  const [mapState, setMapState] = useState({
    ngos: [],
    communityAreas: [],
    donorPickups: [],
    loading: true,
    error: '',
  });

  useEffect(() => {
    let active = true;
    api
      .get('/locations/nearby?lng=77.4126&lat=23.2599&maxDistanceKm=35&type=all')
      .then((res) => {
        if (!active) return;
        setMapState({
          ngos: res.data.ngos || [],
          communityAreas: res.data.communityAreas || [],
          donorPickups: res.data.donorPickups || [],
          loading: false,
          error: '',
        });
      })
      .catch((err) => {
        if (!active) return;
        setMapState((prev) => ({
          ...prev,
          loading: false,
          error: getApiErrorMessage(err, 'Unable to load community map locations.'),
        }));
      });
    return () => {
      active = false;
    };
  }, []);

  if (mapState.loading) return <LoadingSpinner label="Loading community map..." />;
  if (mapState.error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
        {mapState.error}
      </div>
    );
  }

  return (
    <CommunityMap
      ngos={mapState.ngos}
      communityAreas={mapState.communityAreas}
      donorPickups={mapState.donorPickups}
      center={[23.2599, 77.4126]}
      zoom={12}
      height="480px"
      emptyMessage="No active NGOs, community zones, or public pickup points found in this area."
    />
  );
}
```

### C) Loading, Empty & Error States
- **Loading**: Render `<LoadingSpinner />` while `/api/locations/*` requests are in flight.
- **Empty**: Pass `emptyMessage` to `CommunityMap` when all three arrays (`ngos`, `communityAreas`, `donorPickups`) are empty.
- **Error**: Catch Axios errors using `getApiErrorMessage(err)` and show a dismissible alert banner or `useToast().showToast(..., 'error')` instead of silently showing stale demo markers without warning.
