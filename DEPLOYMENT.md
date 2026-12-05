# AnnSetu — Database & Cloud Deployment Guide

## 1. MongoDB Atlas Setup (Primary Persistent Database)

Because local `mongod` and Docker are not installed on every developer host, **MongoDB Atlas** is AnnSetu's primary persistent database.

### Step-by-Step Atlas Cluster Creation
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and click **Create** → choose the **M0 Free Tier** cluster (e.g., AWS Mumbai `ap-south-1` for low latency in India).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions (save the username and password — avoid `@`, `:`, `/` or URL-encode them).
3. Under **Network Access**, add IP `0.0.0.0/0` (Allow Access from Anywhere) so Render/cloud servers and local machines can connect, or add your specific IPs.
4. Click **Connect** → **Drivers (Node.js)** and copy the SRV connection string:
   ```text
   mongodb+srv://<db_username>:<db_password>@<cluster-url>/annsetu?retryWrites=true&w=majority
   ```
5. Put this URI in `server/.env` as `MONGO_URI=...` (never commit `server/.env`).

---

## 2. Explicit Development-Only In-Memory MongoDB Mode

If MongoDB Atlas is not yet configured during local development, you can opt in explicitly to temporary in-memory storage via `mongodb-memory-server`:

```bash
npm run dev:memory
```

- Requires explicit opt-in (`USE_IN_MEMORY_DB=true`).
- Logs a clear warning that all data is temporary and wiped when the process exits.
- Automatically seeds the **Bhopal, Madhya Pradesh** demonstration dataset when `SEED_DEMO_ON_START=true`.
- **Blocked in production:** Setting `USE_IN_MEMORY_DB=true` when `NODE_ENV=production` immediately aborts server startup.

---

## 3. Idempotent Bhopal Demo Seed Script

Seed demonstration data into your configured MongoDB database:

```bash
npm run seed
```

- Idempotent: safe to run repeatedly (upserts demo users & community areas and refreshes demo donations with valid relative preparation/expiry times).
- Refuses to execute when `NODE_ENV=production` so default demo/privileged accounts are never created in production.
- **Demo Credentials (Non-Privileged Public Demo — Password: `Password123!`):**
  - Donor 1 (Hotel): `donor1@annsetu.demo`
  - Donor 2 (Wedding Lawns): `donor2@annsetu.demo`
  - NGO 1: `ngo1@annsetu.demo`
  - NGO 2: `ngo2@annsetu.demo`
  - Volunteer 1: `volunteer1@annsetu.demo`
  - Volunteer 2: `volunteer2@annsetu.demo`
  - Coordinator: Provisioned privately via `DEMO_COORDINATOR_PASSWORD` (default password disabled for public deployment)

---

## 4. Backend Deployment on Render

1. Create a new **Web Service** on Render connected to the repository (or use `render.yaml`).
2. Settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm ci --omit=dev`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Required Environment Variables:
   - `NODE_ENV=production`
   - `USE_IN_MEMORY_DB=false`
   - `MONGO_URI=<your-mongodb-atlas-srv-uri>`
   - `JWT_SECRET=<strong-random-32+-character-secret>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app` (comma-separated for multiple allowed origins)
4. Optional Cloudinary Variables (recommended for cloud image persistence):
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - **Important:** Without Cloudinary credentials, uploaded images are saved to local `server/uploads/` which is **ephemeral** and does not persist across Render restarts or redeployments.

---

## 5. Frontend Deployment on Vercel

1. Import the repository in Vercel.
2. Project Settings:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Environment Variables:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com/api`
4. `client/vercel.json` is already configured with SPA rewrites so direct visits to `/donor/create`, `/ngo/available`, `/community`, etc. resolve to `/index.html`.

---

## 6. Docker & Docker Compose Caveat

`docker-compose.yml`, `server/Dockerfile`, `client/Dockerfile`, and `client/nginx.conf` are included for containerized setups, **but Docker is not installed on the current host and has not been executed or tested here**.
