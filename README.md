# AnnSetu — *No Food Wasted. No One Forgotten.*

AnnSetu is a community-powered surplus food redistribution platform inspired by the community-led food distribution model of the Robin Hood Army. It connects restaurants, hotels, wedding/event organizers, and local individuals with verified NGOs, volunteer runners, and underserved community distribution areas.

## 1. Architecture & Core Workflows

- **Frontend:** React 18 + Vite + Tailwind CSS + React Leaflet (OpenStreetMap)
- **Backend:** Node.js + Express.js + Mongoose + JWT + bcrypt + Multer (Cloudinary optional with local upload fallback)
- **Database:** MongoDB (4 collections with 2dsphere geospatial indexes)

### Dual-Route Rescue Model
1. **NGO Route:** `Donor creates donation` → `NGO claims donation` (auto-creates `PickupTask`) → `Volunteer accepts` → `Collected` → `Delivered`
2. **Community Route:** `Donor creates donation` → `NGOs decline or are unavailable` → `Platform ranks nearby CommunityAreas by Haversine distance & priority` → `Authorized Coordinator approves CommunityArea` (creates `PickupTask`) → `Volunteer accepts` → `Collected` → `Delivered`

## 2. MongoDB Schema Design (4 Collections)

1. **`Users`**: `role` (`donor` | `ngo` | `volunteer` | `coordinator`), `name`, `organizationName`, `donorType` (`restaurant_hotel` | `wedding_event` | `local_individual`), `email`, `phone`, `address`, `city`, `coordinates` (GeoJSON Point), `passwordHash` (bcrypt), `verificationStatus` (`pending` | `verified` | `rejected` — no raw govt ID numbers/images stored), `stats`.
2. **`Donations`**: `donor`, `foodName`, `description`, `category`, `quantity`, `unit`, `mealPackets`, `eventType`, `preparationTime`, `expiryTime`, `pickupLocation` (address, landmark, GeoJSON Point), `pickupCity`, `pickupInstructions`, `allergens`, `foodImage`, `routeType`, `status`, `claimedByNgo`, `declinedByNgos`, `suggestedCommunityAreas`, `approvedCommunityArea`, `approvedByCoordinator`, `statusHistory`.
3. **`PickupTasks`**: `donation`, `routeType`, `destinationType`, `destinationNgo`, `destinationCommunityArea`, `pickupAddress`, `pickupCoordinates`, `dropoffName`, `dropoffAddress`, `dropoffCoordinates`, `distanceKm`, `assignedVolunteer`, `status` (`open` | `accepted` | `collected` | `delivered`), timestamps, `deliveryNotes`, `packetsDelivered`.
4. **`CommunityAreas`**: `name`, `city`, `address`, `landmark`, `coordinates` (GeoJSON Point), `estimatedBeneficiaries`, `priorityLevel`, `preferredFoodTypes`, `localPointOfContact`, `isActive`, `totalMealsReceived`.

## 3. API Endpoint Plan

| Endpoint | Method | Role | Description |
| --- | --- | --- | --- |
| `/api/health` | GET | Public | Health check |
| `/api/auth/register` | POST | Public | Role-specific Donor/NGO/Volunteer registration |
| `/api/auth/login` | POST | Public | JWT + bcrypt login |
| `/api/auth/me` | GET | Auth | Current user profile |
| `/api/auth/users` | GET | Coordinator | List users & verification queue |
| `/api/auth/users/:id/verification` | PATCH | Coordinator | Update `verificationStatus` |
| `/api/donations` | GET / POST | Auth / Donor | List/filter or create food donation |
| `/api/donations/:id/claim` | POST | NGO | Claim donation & spawn PickupTask |
| `/api/donations/:id/decline` | POST | NGO | Decline & optionally escalate to Community Route |
| `/api/donations/:id/escalate-community` | POST | Donor/NGO/Coord | Suggest nearby CommunityAreas |
| `/api/donations/:id/approve-community` | POST | Coordinator | Approve CommunityArea & spawn PickupTask |
| `/api/tasks` | GET | Auth | List open or assigned volunteer pickup tasks |
| `/api/tasks/:id/accept` | POST | Volunteer | Accept an open pickup task |
| `/api/tasks/:id/status` | PATCH | Volunteer/Coord | Transition `accepted` → `collected` → `delivered` |
| `/api/community-areas` | GET / POST | Public / Coord | List or create community distribution areas |
| `/api/dashboard/overview` | GET | Public | Platform impact stats & Leaflet map feed |

## 4. Folder Structure

```text
AnnSetu/
├── client/                  # React + Vite + Tailwind + Leaflet frontend
│   ├── src/
│   │   ├── api/             # Axios client & error helper
│   │   ├── components/      # Navbar, Footer, MapExplorer, StatusBadge, ProtectedRoute
│   │   ├── context/         # AuthContext (JWT persistence)
│   │   └── pages/           # Landing, Auth, LiveMap, Donor/NGO/Volunteer/Coordinator dashboards
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vercel.json
├── server/                  # Express + Mongoose backend
│   ├── src/
│   │   ├── config/          # env, db, cloudinary
│   │   ├── controllers/     # auth, donation, task, community, dashboard
│   │   ├── middleware/      # JWT protect, role guard, multer upload, error handler
│   │   ├── models/          # User, Donation, PickupTask, CommunityArea
│   │   ├── routes/          # Express routers
│   │   ├── seeds/           # Demo dataset seeder
│   │   └── utils/           # Haversine distance & city centroid resolver
│   ├── tests/               # Node test suite with mongodb-memory-server
│   └── Dockerfile
├── docker-compose.yml
└── render.yaml
```

## 5. Local Development & Verification

```bash
# 1. Install dependencies
npm --prefix server install
npm --prefix client install

# 2. Seed sample data (requires MongoDB running locally or MONGO_URI in server/.env)
npm run seed

# 3. Run backend & frontend
npm run dev:server
npm run dev:client

# 4. Run automated workflow tests (uses in-memory MongoDB)
npm run test:server

# 5. Or launch entire stack with Docker Compose
docker compose up --build
```

### Seeded Demo Accounts (Password: `Password123!`)
- **Donor:** `donor@annsetu.org`
- **Partner NGO:** `ngo@annsetu.org`
- **Volunteer:** `volunteer@annsetu.org`
- **Coordinator:** `coordinator@annsetu.org`
