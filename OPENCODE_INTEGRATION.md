# OpenCode Independent Modules (Agent 2)

This document covers the **independent frontend modules** added for AnnSetu without modifying the main authentication, donation, NGO, or volunteer flows.

## Files created

- `client/src/components/AskRobin.jsx` — floating FAQ chatbot component (rule-based, no backend calls).
- `client/src/components/CommunityMap.jsx` — independent OpenStreetMap/Leaflet map component with filters, search, and marker popups.
- `client/src/components/mapDemoData.js` — clearly labeled demo data for the map (for local preview/integration fallback).
- `OPENCODE_INTEGRATION.md` — this integration guide.

## Dependencies

Required (already present in `client/package.json` in this repo):
- `react`
- `react-dom`
- `lucide-react`
- `leaflet`
- `react-leaflet`

No new npm dependencies were installed.

If integrating into another AnnSetu clone that is missing map deps, install:
```bash
npm --prefix client install leaflet react-leaflet
```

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
| `quickActions` | `Array<{label, value?, href?, route?}>` | built-in 4 actions | Buttons shown under chat. `value` is the question sent to chat. |
| `onNavigate` | `(action) => void` | `undefined` | Called when a quick action has `href`/`route`. Use this to wire app routing. |
| `initialOpen` | boolean | `false` | Opens chat on mount |
| `className` | string | `""` | Extra classes for floating container |

### Configurable quick actions / routing example
```jsx
import { useNavigate } from 'react-router-dom';
import AskRobin from './components/AskRobin';

function AppShell() {
  const navigate = useNavigate();
  return (
    <AskRobin
      onNavigate={(action) => {
        const to = action.route || action.href;
        if (to) navigate(to);
      }}
      quickActions={[
        { label: 'Donate Food', value: 'How can I donate food?', route: '/dashboard/donor' },
        { label: 'Find NGOs', value: 'How can NGOs claim food?', route: '/map' },
        { label: 'Become a Volunteer', value: 'How can I volunteer?', route: '/auth?mode=register' },
        { label: 'Explore Map', value: 'How does the map work?', route: '/map' },
      ]}
    />
  );
}
```

### Behavior / safety
- Rule-based FAQ only (no AI/backend dependency).
- Answers predefined AnnSetu questions and shows a safe fallback for unknown questions.
- Does **not** create donations, claim food, or perform account/backend actions.
- Includes welcome message, message history, clear-chat, send button, Enter-to-send, and mobile-friendly layout.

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
| `ngos` | array | demo NGOs | NGO markers (green). |
| `communityAreas` | array | demo community areas | Community distribution markers (orange). |
| `donorPickups` | array | demo donor pickups | Donor pickup markers (blue). **Public pickup points only.** |
| `center` | `[lat, lng]` | `[28.6139, 77.209]` | Initial map center. |
| `zoom` | number | `11` | Initial zoom. |
| `height` | string | `"520px"` | Map container height. |
| `showFilters` | boolean | `true` | Show category filter toggles. |
| `showSearch` | boolean | `true` | Show locality/search input. |
| `title` | string | `"Community Redistribution Map"` | Section title. |
| `emptyMessage` | string | built-in | Shown when no data is available. |
| `className` | string | `""` | Wrapper classes. |

### Expected data structure
The component is tolerant of a few field name variants. Preferred shapes:

#### NGO
```js
{
  id: 'ngo-1',
  name: 'Roti Sewa Collective',
  address: 'Connaught Place, New Delhi',
  contact: '+91 90000 00000',
  availability: 'Daily, 9:00 AM - 8:00 PM',
  coordinates: [77.209, 28.6315] // [lng, lat] (GeoJSON style) OR [lat, lng] OR {lat, lng}
}
```

#### Community area
```js
{
  id: 'community-1',
  name: 'Yamuna Bank Community Point',
  locality: 'Yamuna Bank, Delhi',
  estimatedBeneficiaries: 180,
  mealRequirement: 'Approx. 180 meals/day',
  landmark: 'Public distribution point near community hall',
  coordinates: [77.276, 28.6239]
}
```

#### Donor pickup (public)
```js
{
  id: 'pickup-1',
  donorName: 'Spice Garden Restaurant',
  foodName: 'Cooked Rice & Dal',
  quantity: '40 meal packets',
  pickupLocation: 'Kitchen Gate, Rajiv Chowk, New Delhi',
  coordinates: [77.2195, 28.6328]
}
```

### Connecting real backend/API data
```jsx
import { useEffect, useState } from 'react';
import CommunityMap from './components/CommunityMap';
import { api } from '../api/client'; // existing app client (example)

export default function LiveMapPage() {
  const [data, setData] = useState({ ngos: [], communityAreas: [], donorPickups: [] });

  useEffect(() => {
    async function load() {
      // Replace with real endpoints when available:
      const [ngosRes, areasRes, donationsRes] = await Promise.all([
        api.get('/ngos/public'),
        api.get('/community-areas'),
        api.get('/donations/public-pickups'),
      ]);

      setData({
        ngos: ngosRes.data,
        communityAreas: areasRes.data,
        donorPickups: donationsRes.data.map((d) => ({
          id: d._id,
          donorName: d.donorName,
          foodName: d.foodName,
          quantity: `${d.mealPackets} meal packets`,
          pickupLocation: d.pickupLocation?.address,
          coordinates: d.pickupLocation?.coordinates, // [lng,lat]
        })),
      });
    }
    load().catch(console.error);
  }, []);

  return <CommunityMap {...data} center={[28.6139, 77.209]} zoom={11} />;
}
```

### Empty-state handling
- If all arrays are empty, the map shows the configured `emptyMessage`.
- If data exists but filters/search hide everything, it shows a "no locations match" message.
- Invalid/missing coordinates are skipped safely (no crash).

### Map center configuration
Pass `center={[lat, lng]}` and `zoom={number}` from app config/env or user location:
```jsx
<CommunityMap center={[19.076, 72.8777]} zoom={12} /> {/* Mumbai example */}
```

### Privacy note
- Do **not** pass private household addresses/coordinates into `donorPickups`.
- Use public pickup points / NGO-approved distribution points only.

## 3) Demo data

`client/src/components/mapDemoData.js` exports:
- `demoNgos`
- `demoCommunityAreas`
- `demoDonorPickups`
- `demoMapData`

All demo records are explicitly labeled `(Demo)` and should be replaced by verified backend data for production.

## Testing performed

Component-level checks run locally (no unrelated app files modified):

- `node --input-type=module` import/smoke checks for `mapDemoData.js`: **PASS** (3 NGOs, 2 community areas, 2 donor pickups; demo labels present).
- `esbuild` bundle/syntax check for `AskRobin.jsx`: **PASS**.
- `esbuild` bundle/syntax check for `CommunityMap.jsx`: **PASS**.
- Static feature check confirmed required FAQ answers (all 10), quick actions (4), unknown fallback, clear chat, configurable nav callback, and no backend action claims: **PASS**.
- Static feature check confirmed map filters/search/popups/empty-state handling and coordinate normalization: **PASS**.

Not run (environment / integration constraints):
- Full `vite` dev server / browser-click E2E was not executed because the main app entry files/routes are owned by the other agent and this task required isolated module work.
- Mobile visual verification should be done after the main app imports these components (responsive classes are included).

## Known limitations

- AskRobin is rule-based keyword matching (not an LLM). Complex phrasing may get the fallback response.
- Search filters markers by text and pans to the first match; it does not use a geocoding API.
- Map demo coordinates are demonstration-only and not verified service locations.
- `CommunityMap` depends on Leaflet CSS being loaded globally (`import 'leaflet/dist/leaflet.css'`, already present in `client/src/index.css`).
- Full in-app route wiring should be done by the main app owner (this module exposes `onNavigate`/props to avoid route assumptions).
