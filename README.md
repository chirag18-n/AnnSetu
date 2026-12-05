# AnnSetu — *No Food Wasted. No One Forgotten.*

AnnSetu is a community-powered surplus food redistribution platform connecting restaurants, hotels, wedding/event organizers, and local individuals with verified NGOs, volunteer runners, and underserved community distribution areas. *(Independent civic-tech project; not officially affiliated with any external organization.)*

## 1. Architecture & Core Workflows

- **Frontend:** React 18 + Vite + Tailwind CSS
- **Backend:** Node.js + Express.js + Mongoose + JWT + bcrypt + Multer (Cloudinary optional with local upload fallback)
- **Database:** MongoDB (4 collections with `2dsphere` GeoJSON `[lng, lat]` indexes)

### Dual-Route Rescue Model
1. **NGO Route:** `Donor creates donation` → `NGO claims donation atomically` (creates `PickupTask`) → `Volunteer accepts` → `Collected` → `Delivered`
2. **Community Route:** `Donor creates donation` → `NGOs unavailable or decline` → `Platform ranks nearby CommunityAreas` → `Authorized Coordinator explicitly approves CommunityArea` (creates `PickupTask`) → `Volunteer accepts` → `Collected` → `Delivered`

Food is never automatically redirected without authorized approval, and expired food is blocked from claims, routing, and pickup.

## 2. MongoDB Schema Design (4 Collections)

1. **`Users`**: `role` (`donor` | `ngo` | `volunteer` | `coordinator`), `name`, `organizationName`, `donorType` (`restaurant_hotel` | `wedding_event` | `local_individual`), `email`, `phone`, `address`, `city`, `coordinates` (GeoJSON Point), `passwordHash` (bcrypt), `verificationStatus` (`pending` | `verified` | `rejected` — no raw govt ID numbers/images stored), `stats`.
2. **`Donations`**: `donor`, `foodName`, `description`, `category`, `quantity`, `unit`, `mealPackets`, `eventType`, `preparationTime`, `expiryTime`, `pickupLocation` (address, landmark, GeoJSON Point), `pickupCity`, `pickupInstructions`, `allergens`, `foodImage`, `routeType`, `status`, `claimedByNgo`, `declinedByNgos`, `suggestedCommunityAreas`, `approvedCommunityArea`, `approvedByCoordinator`, `statusHistory`.
3. **`PickupTasks`**: `donation`, `routeType`, `destinationType`, `destinationNgo`, `destinationCommunityArea`, `pickupAddress`, `pickupCoordinates`, `dropoffName`, `dropoffAddress`, `dropoffCoordinates`, `distanceKm`, `assignedVolunteer`, `status` (`open` | `accepted` | `collected` | `delivered`), timestamps, `deliveryNotes`, `packetsDelivered`.
4. **`CommunityAreas`**: `name`, `city`, `address`, `landmark`, `coordinates` (GeoJSON Point), `estimatedBeneficiaries`, `priorityLevel`, `preferredFoodTypes`, `localPointOfContact`, `isActive`, `totalMealsReceived`.

## 3. API Endpoint Plan

| Endpoint | Method | Role | Description |
| --- | --- | --- | --- |
| `/api/health` | GET | Public | API & MongoDB health check |
| `/api/auth/register` | POST | Public | Role-specific Donor/NGO/Volunteer registration |
| `/api/auth/login` | POST | Public | JWT + bcrypt login |
| `/api/auth/me` | GET | Auth | Current user profile |
| `/api/auth/users` | GET | Coordinator | List users & verification queue |
| `/api/auth/users/:id/verification` | PATCH | Coordinator | Update `verificationStatus` |
| `/api/donations` | GET / POST | Auth / Donor | List/filter or create food donation |
| `/api/donations/mine` | GET | Donor/Coord | Current donor's listings |
| `/api/donations/my-claims` | GET | NGO/Coord | Current NGO's claimed donations |
| `/api/donations/:id` | GET | Auth | Single donation + pickup task |
| `/api/donations/:id/suggested-destinations` | GET | Auth | Ranked nearby NGOs & CommunityAreas |
| `/api/donations/:id/claim` | PATCH | NGO | Atomic NGO claim (prevents duplicates & expired batches) |
| `/api/donations/:id/decline` | PATCH | NGO | Decline & suggest CommunityAreas |
| `/api/donations/:id/assign` | PATCH | NGO/Coord | Assign volunteer to open task |
| `/api/donations/:id/status` | PATCH | Owner/NGO/Coord | Validate status transitions |
| `/api/donations/:id/community-distribution` | POST | Coordinator | Authorized Community Route approval |
| `/api/tasks/available` | GET | Volunteer/Coord | Non-expired open pickup tasks |
| `/api/tasks/mine` | GET | Volunteer/Coord | Volunteer's assigned/completed tasks |
| `/api/tasks/:id/accept` | PATCH | Volunteer | Atomic task acceptance |
| `/api/tasks/:id/status` | PATCH | Volunteer/Coord | `accepted` → `collected` → `delivered` |
| `/api/locations/ngos` | GET | Public | NGO markers (`[lng, lat]`) |
| `/api/locations/communities` | GET | Public | Community distribution area markers |
| `/api/locations/nearby` | GET | Public | GeoJSON `$near` query (`ngos`, `communities`, `donorPickups`) |
| `/api/dashboard/stats` | GET | Public | Real MongoDB impact statistics |

## 4. Running & Testing

```bash
# 1. Install dependencies
npm --prefix server install
npm --prefix client install

# 2. Seed sample data (requires MongoDB Atlas / local MongoDB in server/.env)
npm run seed

# 3. Run backend & frontend (or use dev:memory for explicit temporary in-memory DB)
npm run dev:server
# OR: npm run dev:memory
npm run dev:client

# 4. Run automated workflow tests (uses in-memory MongoDB)
npm run test:server

# 5. Build frontend for production
npm run build:client
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for MongoDB Atlas, Vercel, Render, and Docker details.

### Seeded Bhopal Demo Accounts (Development Only — Password: `Password123!`)
- **Donors:** `donor1@annsetu.demo`, `donor2@annsetu.demo`
- **Partner NGOs:** `ngo1@annsetu.demo`, `ngo2@annsetu.demo`
- **Volunteers:** `volunteer1@annsetu.demo`, `volunteer2@annsetu.demo`
- **Coordinator:** `coordinator@annsetu.demo`
