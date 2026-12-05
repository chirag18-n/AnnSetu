# OpenCode Independent Modules (Agent 2)

This document covers the **independent frontend modules** added for AnnSetu without modifying the main authentication, donation, NGO, or volunteer flows.

## Files created / updated

- `client/src/components/AskRobin.jsx` — floating FAQ chatbot component (rule-based, no backend calls).
- `client/src/components/CommunityMap.jsx` — independent OpenStreetMap/Leaflet map component with filters, search, marker popups, loading/error/empty states.
- `client/src/components/SuggestedDestinations.jsx` — reusable NGO/community suggestion cards with select/approval callbacks (no backend mutation).
- `client/src/components/mapDemoData.js` — clearly labeled **demonstration-only** data for local preview/integration fallback.
- `OPENCODE_INTEGRATION.md` — this integration guide.

## Dependencies

Required (already present in `client/package.json` in this repo):
- `react` `^18.3.1`
- `react-dom` `^18.3.1`
- `lucide-react` `^0.469.0`
- `leaflet` `^1.9.4`
- `react-leaflet` `^4.2.1`

No new npm dependencies were installed by Agent 2.

If integrating into another AnnSetu clone that is missing map deps:
```bash
npm --prefix client install leaflet react-leaflet lucide-react
```

## Required CSS / setup

Leaflet CSS must be imported once globally (already present in this repo):
```js
// client/src/index.css
import 'leaflet/dist/leaflet.css';
```

Also ensure the map container has a non-zero height (the component's `height` prop handles this; default `520px`).

## Contract alignment (read from `origin/feature/core-app:AGENT_INTEGRATION.md`)

- Confirmed routes: Donate Food `/donor/create`, Find/Browse NGO donations `/ngo/available`, Become a Volunteer `/volunteer/available`, Explore Map/Community Zones `/community` (`/community` is public read).
- Role-protected actions must be handled by the main app's auth/navigation logic (AskRobin only emits callbacks; it never performs actions).
- Location endpoints: `GET /api/locations/ngos` (`{ngos}`), `GET /api/locations/communities` (`{communityAreas}`), `GET /api/locations/nearby?lng=&lat=&maxDistanceKm=&type=` (`{ngos, communityAreas, donorPickups}`), `GET /api/donations/:id/suggested-destinations` (protected).
- Backend coordinates are GeoJSON `[longitude, latitude]`. Components convert to Leaflet `[latitude, longitude]`.
- Do not auto-display demo data when real API responses are empty. Pass real API arrays; use demo data only for explicit local preview.

## 1) AskRobin chatbot

### Import
```jsx
import AskRobin from './components/AskRobin';

export default function App() {
  return (
    <>
      {/* existing app */}
      <AskRobin />
    </>
  );
}
```

### Props (all optional)
| Prop | Type | Default | Notes |
|---|---|---|---|
| `title` | string | `"Ask Robin"` | Header title |
| `subtitle` | string | `"AnnSetu help assistant"` | Header subtitle |
| `quickActions` | `Array<{label, value?, action?, href?, route?}>` | built-in 4 actions | Buttons shown in chat. `value` is the question sent to chat. |
| `onAction` | `(action) => void` | `undefined` | Preferred callback for quick actions (navigation/analytics). |
| `onNavigate` | `(action) => void` | `undefined` | Alias for `onAction`. |
| `initialOpen` | boolean | `false` | Opens chat on mount |
| `className` | string | `""` | Extra classes for floating container |

### Configurable navigation callback (use Agent 1 routes)
```jsx
import { useNavigate } from 'react-router-dom';
import AskRobin from './components/AskRobin';

function AskRobinShell() {
  const navigate = useNavigate();
  return (
    <AskRobin
      onAction={(action) => {
        const target = action?.route || action?.href;
        if (target) navigate(target); // main app/ProtectedRoute handles auth/role guards
      }}
      quickActions={[
        { label: 'Donate Food', value: 'How can I donate surplus food?', action: 'donate', route: '/donor/create' },
        { label: 'Browse Donations', value: 'How do NGOs claim donations?', action: 'ngos', route: '/ngo/available' },
        { label: 'Volunteer Tasks', value: 'How do volunteers pick up food?', action: 'volunteer', route: '/volunteer/available' },
        { label: 'Community Zones', value: 'How does community distribution work?', action: 'map', route: '/community' },
      ]}
    />
  );
}
```

### Behavior / safety
- Rule-based FAQ only (no AI/backend dependency, no API key).
- Covers the 10 predefined AnnSetu questions + safe fallback for unknown questions.
- Includes welcome message, conversation history, clear chat, typing indicator, auto-scroll, Enter-to-send, Escape-to-close, and mobile-friendly layout.
- Does **not** create donations, claim food, or perform account/backend actions.

## 2) CommunityMap

### Import
```jsx
import CommunityMap from './components/CommunityMap';

export default function MapPage() {
  return <CommunityMap />;
}
```

### Props
| Prop | Type | Default | Notes |
|---|---|---|---|
| `ngos` | array | `[]` | NGO markers (green). |
| `communities` (or `communityAreas`) | array | `[]` | Community distribution markers (orange). `communities` preferred. |
| `donations` (or `donorPickups`) | array | `[]` | Food pickup markers (blue). **Public pickup points only.** `donations` preferred. |
| `center` | `[lat, lng]` | `[28.6139, 77.209]` | Initial map center (Leaflet order). |
| `zoom` | number | `11` | Initial zoom. |
| `height` | string | `"520px"` | Map container height. |
| `showFilters` | boolean | `true` | Category filter toggles. |
| `showSearch` | boolean | `true` | Locality/search input. |
| `title` | string | `"Community Redistribution Map"` | Section title. |
| `emptyMessage` | string | built-in | Shown when no data is available. |
| `loading` | boolean | `false` | Shows loading overlay. |
| `error` | string \| null | `null` | Shows error overlay. |
| `onSelectLocation` | `(payload) => void` | `undefined` | Called on marker click: `{ type, item, coordinates }`. |
| `enableUserLocation` | boolean | `true` | Shows "Use my location" button (requests browser permission on click only). |
| `className` | string | `""` | Wrapper classes. |

### Expected data structures (flexible)
Component accepts common field aliases. Preferred shapes:

#### NGO
```js
{
  id: 'ngo-1',                // or _id
  name: 'Roti Sewa Collective', // or organizationName
  address: 'Connaught Place, New Delhi',
  contact: '+91 90000 00000', // or phone
  availability: 'Daily, 9:00 AM - 8:00 PM',
  coordinates: [77.209, 28.6315] // GeoJSON [lng, lat] (preferred) OR [lat,lng] OR {lat,lng}
}
```

#### Community area
```js
{
  id: 'community-1',
  name: 'Yamuna Bank Community Point', // or areaName
  locality: 'Yamuna Bank, Delhi',
  address: 'Optional address',
  estimatedBeneficiaries: 180,          // or beneficiaries
  mealRequirement: 'Approx. 180 meals/day',
  landmark: 'Public distribution point near community hall', // or distributionPoint
  availability: '6:00 PM - 8:00 PM',
  coordinates: { type: 'Point', coordinates: [77.276, 28.6239] } // also supported
}
```

#### Donation / food pickup (public only)
```js
{
  id: 'pickup-1',
  donorName: 'Spice Garden Restaurant', // or name/organizationName
  foodName: 'Cooked Rice & Dal',
  quantity: '40 meal packets',          // or mealPackets
  pickupLocation: 'Kitchen Gate, Rajiv Chowk, New Delhi', // or address or pickupLocation.address
  coordinates: [77.2195, 28.6328]      // or pickupLocation.coordinates
}
```

### GeoJSON coordinate conversion
- Backend GeoJSON coordinates are `[longitude, latitude]`.
- Leaflet expects `[latitude, longitude]`.
- `CommunityMap` auto-converts using `toLatLng()` (exported) and also accepts `{lat,lng}` objects and GeoJSON `Point` objects.
- Invalid coordinates are skipped safely (no crash).

### Backend integration example (Agent 1 contract)
```jsx
import { useEffect, useState } from 'react';
import CommunityMap from './components/CommunityMap';
// import { api } from '../api/client'; // existing app client (Antigravity-owned)

export default function LiveMapPage() {
  const [state, setState] = useState({ loading: true, error: null, ngos: [], communities: [], donations: [] });

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        // Contract endpoints:
        // GET /api/locations/nearby?lng=77.209&lat=28.6139&maxDistanceKm=30&type=all
        // returns { ngos, communityAreas, donorPickups } (GeoJSON [lng,lat])
        const res = await api.get('/locations/nearby?lng=77.209&lat=28.6139&maxDistanceKm=30&type=all');
        if (!mounted) return;
        setState({
          loading: false,
          error: null,
          ngos: res.data?.ngos || [],
          communities: res.data?.communityAreas || [],
          donations: res.data?.donorPickups || [],
        });
      } catch (e) {
        if (!mounted) return;
        setState((s) => ({ ...s, loading: false, error: e?.message || 'Failed to load map data' }));
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  // When real API returns an empty array, show empty state (do NOT auto-inject demo data).
  return <CommunityMap {...state} center={[28.6139, 77.209]} zoom={11} height="480px" />;
}
```

### Empty-state handling
- No data: shows `emptyMessage` (do **not** auto-inject demo records when real API returns empty).
- Data exists but filters/search hide all: shows "no locations match" message.
- Error: shows error overlay; loading: shows loading overlay.

### User location / distance
- "Use my location" requests browser geolocation only on user click (explicit permission).
- When available, popups show approximate straight-line distance (Haversine). This is an estimate, not route distance.

### Privacy / safety
- Do **not** pass private household addresses/coordinates into `donations`/pickup markers.
- Use public pickup points / NGO-approved distribution points only.
- Demo records are labeled `(Demo)` and must not be shown as verified production locations.

## 3) SuggestedDestinations

### Import
```jsx
import SuggestedDestinations from './components/SuggestedDestinations';
```

### Props
| Prop | Type | Default | Notes |
|---|---|---|---|
| `ngos` | array | `[]` | Suggested NGOs |
| `communities` (or `communityAreas`) | array | `[]` | Suggested community areas |
| `fromCoordinates` | `[lng,lat]` / `[lat,lng]` / `{lat,lng}` | `null` | Used for approximate distance |
| `loading` | boolean | `false` | Loading state |
| `error` | string \| null | `null` | Error state |
| `selectedId` | string | `null` | Highlights selected card |
| `onSelect` | `(payload) => void` | `undefined` | Selection callback (no backend mutation) |
| `onApprove` | `(payload) => void` | `undefined` | Called only on user click; Antigravity should connect to authorized backend approval |
| `approveLabel` | string | `"Request Coordinator Approval"` | Button label |
| `emptyMessage` | string | built-in | Empty state |
| `className` | string | `""` | Wrapper classes |

### Example
```jsx
<SuggestedDestinations
  ngos={suggestedNgos}
  communities={suggestedAreas}
  fromCoordinates={donation.pickupLocation?.coordinates} // GeoJSON [lng,lat]
  selectedId={selectedDestinationId}
  onSelect={(payload) => setSelectedDestination(payload)}
  onApprove={(payload) => requestCoordinatorApproval(payload)} // owned by main app/backend
/>
```

## 4) Demo data

`client/src/components/mapDemoData.js` exports:
- `demoMapCenter` (`[lat,lng]`)
- `demoNgos`, `demoCommunityAreas`, `demoDonorPickups`
- `demoMapData` (grouped)

All demo records are explicitly labeled `(Demo)` and should be replaced by verified backend data for production. Do not auto-display demos when real API returns an empty result.

## Test results (Agent 2)

Executed (PASS):
- `node --input-type=module` smoke check for `mapDemoData.js`: exports load; counts `ngos=3, communities=2, donors=2`; demo labels present.
- `esbuild` bundle/syntax check: `client/src/components/AskRobin.jsx` (PASS).
- `esbuild` bundle/syntax check: `client/src/components/CommunityMap.jsx` (PASS).
- `esbuild` bundle/syntax check: `client/src/components/SuggestedDestinations.jsx` (PASS).
- Static verification: AskRobin contains all 10 required FAQ answers, quick actions, fallback, typing indicator, clear chat, Enter/Escape handling, configurable `onAction/onNavigate` callbacks, and no backend-action claims.
- Static verification: CommunityMap supports `communities/donations` props, GeoJSON `[lng,lat]` conversion via `toLatLng`, loading/error/empty states, filters, search, legend/count, user-location button (permission on click), and popup fields.

Not executed (reporting only, not claimed as pass):
- Full Vite app dev-server/browser E2E and visual mobile QA inside the main Antigravity-owned app shell (main app wiring/routes are not owned by Agent 2 in this environment).
- `vite build` for the full app was not run as a final gate because shared repo has in-progress/unrelated changes from Antigravity; component-level bundle checks above were run instead.

## Known limitations

- AskRobin is rule-based keyword matching (not an LLM). Complex phrasing may get the fallback response.
- Search filters visible records by text and pans to the first match; it does not use a geocoding/place API.
- Distance is approximate straight-line (Haversine), not travel distance.
- Demo coordinates are illustrative only and not verified service locations.
- `CommunityMap` depends on Leaflet CSS being loaded globally (`import 'leaflet/dist/leaflet.css'`).
- Full route wiring and backend endpoint hookups should be done by the main app owner (callbacks/props are exposed to avoid hardcoded routes and API assumptions).
