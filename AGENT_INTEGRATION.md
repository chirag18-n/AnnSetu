# AnnSetu Agent Integration Contract (`AGENT_INTEGRATION.md`)

This contract defines the integration interface between **Agent 1** (core backend, auth, workflows, dashboards) on branch `feature/core-app` and **OpenCode** (`AskRobin.jsx`, `CommunityMap.jsx`, `mapDemoData.js`).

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

## 3. Frontend Route Names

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

## 4. Location API Response Formats

All GeoJSON coordinates in MongoDB and API responses follow `[longitude, latitude]` order (`2dsphere` indexed).

### `GET /api/locations/ngos` (Public)
Query params: `?city=New+Delhi&verifiedOnly=true`
```json
{
  "ngos": [
    {
      "id": "67...",
      "_id": "67...",
      "name": "Asha Annadaan Foundation",
      "organizationName": "Asha Annadaan Foundation",
      "address": "42B Karol Bagh Institutional Area",
      "city": "New Delhi",
      "contact": "+91 98182 33091",
      "verificationStatus": "verified",
      "coordinates": [77.1902, 28.6518],
      "geoJson": { "type": "Point", "coordinates": [77.1902, 28.6518] }
    }
  ]
}
```

### `GET /api/locations/communities` (Public)
Query params: `?city=New+Delhi&lat=28.6139&lng=77.209`
```json
{
  "communityAreas": [
    {
      "id": "67...",
      "_id": "67...",
      "name": "Yamuna Pushta Night Shelter & Basti",
      "locality": "Near Kashmere Gate ISBT Ring Road, New Delhi",
      "city": "New Delhi",
      "address": "Near Kashmere Gate ISBT Ring Road",
      "landmark": "Opposite Yamuna Ghat Gate 3",
      "estimatedBeneficiaries": 220,
      "priorityLevel": "high",
      "preferredFoodTypes": ["cooked_meals", "packaged_food"],
      "localPointOfContact": { "name": "Ramesh Pradhan", "phone": "+91 98711 20304" },
      "totalMealsReceived": 480,
      "coordinates": [77.2314, 28.6675],
      "geoJson": { "type": "Point", "coordinates": [77.2314, 28.6675] },
      "distanceKm": 6.12
    }
  ]
}
```

### `GET /api/locations/nearby` (Public)
Query params: `?lng=77.209&lat=28.6139&maxDistanceKm=25&type=all` (`type`: `all | ngos | communities | donations`)
```json
{
  "ngos": [ "...ngo objects with distanceKm..." ],
  "communityAreas": [ "...community objects with distanceKm..." ],
  "donorPickups": [
    {
      "id": "67...",
      "donorName": "Saffron Courtyard Hotel & Banquets",
      "foodName": "Vegetable Biryani & Dal Tadka Trays",
      "quantity": "120 meal packets",
      "pickupLocation": "14 Janpath Road, Connaught Place, New Delhi",
      "coordinates": [77.2195, 28.6289],
      "distanceKm": 1.96
    }
  ]
}
```
> Privacy rule: `donorPickups` excludes `local_individual` residential locations so private home addresses are never exposed publicly.

### `GET /api/donations/:id/suggested-destinations` (Protected)
Requires `Authorization: Bearer <token>`. Returns ranked non-declining NGOs and active `CommunityArea`s sorted by Haversine distance (`distanceKm`) from the donation's pickup point.

---

## 5. Authentication Requirements

- **Token storage**: `localStorage.getItem('annsetu_token')` (JWT signed with `JWT_SECRET`, attached by `client/src/api/client.js` as `Authorization: Bearer <token>`).
- **Public endpoints** (no token required): `GET /api/health`, `GET /api/dashboard/stats`, `GET /api/locations/ngos`, `GET /api/locations/communities`, `GET /api/locations/nearby`, `POST /api/auth/login`, `POST /api/auth/register`.
- **Protected endpoints**: All `/api/donations/*`, `/api/tasks/*`, `POST /api/locations/communities`, `GET /api/auth/me`, `GET /api/auth/users`, `PATCH /api/auth/users/:id/verification`.
- **Verification**: Uses `verificationStatus` (`pending`, `verified`, `rejected`). No government ID numbers or photographs are collected.

---

## 6. Expected Map Marker Data Structure (`CommunityMap.jsx`)

`CommunityMap` accepts:
- `ngos`: `{ id, name, address, contact, coordinates: [lng, lat] }` (directly satisfied by `res.data.ngos` from `GET /api/locations/ngos`)
- `communityAreas`: `{ id, name, locality, landmark, estimatedBeneficiaries, coordinates: [lng, lat] }` (directly satisfied by `res.data.communityAreas` from `GET /api/locations/communities`)
- `donorPickups`: `{ id, donorName, foodName, quantity, pickupLocation, coordinates: [lng, lat] }` (directly satisfied by `res.data.donorPickups` from `GET /api/locations/nearby`)

---

## 7. Recommended Chatbot Navigation Callbacks (`AskRobin.jsx`)

Pass React Router's `navigate` into `AskRobin`'s `onNavigate` prop and align `quickActions` with our live route paths:

```jsx
import { useNavigate } from 'react-router-dom';
import AskRobin from './components/AskRobin';

function AskRobinShell() {
  const navigate = useNavigate();

  return (
    <AskRobin
      onNavigate={(action) => {
        const target = action?.route || action?.href;
        if (target) navigate(target);
      }}
      quickActions={[
        { label: 'Donate Food', value: 'How can I donate surplus food?', route: '/donor/create' },
        { label: 'Browse Donations', value: 'How do NGOs claim donations?', route: '/ngo/available' },
        { label: 'Volunteer Tasks', value: 'How do volunteers pick up food?', route: '/volunteer/available' },
        { label: 'Community Zones', value: 'How does community distribution work?', route: '/community' },
      ]}
    />
  );
}
```

---

## 8. Integration Instructions for `AskRobin.jsx` and `CommunityMap.jsx`

1. **Mounting `AskRobin.jsx` globally**:
   - In `client/src/App.jsx`, render `<AskRobinShell />` inside `<BrowserRouter>` right below `<Footer />`.
2. **Mounting `CommunityMap.jsx` on `CommunityDistributionPage.jsx`**:
   - Replace or mount above `<div id="community-map-integration-slot" />` inside `client/src/pages/CommunityDistributionPage.jsx`:
   ```jsx
   import CommunityMap from '../components/CommunityMap';
   // Fetch from /api/locations/nearby?lng=77.209&lat=28.6139&maxDistanceKm=30
   <CommunityMap
     ngos={nearby.ngos}
     communityAreas={nearby.communityAreas}
     donorPickups={nearby.donorPickups}
     center={[28.6139, 77.209]}
     zoom={11}
     height="480px"
   />
   ```
3. **CSS dependency**: `import 'leaflet/dist/leaflet.css';` is already loaded at the top of `client/src/index.css`.
