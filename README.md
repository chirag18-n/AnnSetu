# AnnSetu — *No Food Wasted. No One Forgotten.*

> **Live Demo:** [https://annsetu-client.vercel.app/](https://annsetu-client.vercel.app/)
> **Backend API:** [https://annsetu-4o0r.onrender.com/api/health](https://annsetu-4o0r.onrender.com/api/health)
> **GitHub Repository:** [https://github.com/chirag18-n/AnnSetu](https://github.com/chirag18-n/AnnSetu)

## Project Overview

**AnnSetu** is a community-powered surplus food redistribution platform connecting restaurants, hotels, wedding/event organizers, and local individuals with verified NGOs, volunteer runners, and underserved community distribution areas.

## Live Deployment

- **Frontend (Vercel):** [https://annsetu-client.vercel.app/](https://annsetu-client.vercel.app/)
- **Backend API (Render):** [https://annsetu-4o0r.onrender.com](https://annsetu-4o0r.onrender.com) (`GET /api/health`)
- **Database:** MongoDB Atlas (`2dsphere` GeoJSON cluster)

## Problem Statement

Large quantities of safe, edible food from hospitality venues, weddings, events, and households go to waste every day because matching surplus batches with nearby receivers before spoilage is fragmented. Even when surplus is reported, nearby NGOs may lack cold-storage capacity or transport during off-peak hours, leaving edible meals stranded.

## Solution

AnnSetu provides a coordinated dual-route food rescue workflow with strict safety, privacy, and authorization controls:

1. **NGO Route**: `Donor creates donation` → `NGO claims atomically` (preventing duplicate claims and blocking expired food) → `Volunteer accepts pickup` → `Collected` → `Delivered`.
2. **Community Route**: When suitable NGOs are unavailable or decline, AnnSetu ranks nearby public `CommunityAreas` by geospatial distance and priority, and an **authorized coordinator explicitly approves** the destination before volunteers pick up and deliver. Food is never automatically redirected without authorized approval.

## Core Features

- **Role-Based Portals**: Dedicated dashboards and workflows for **Donors**, **NGOs**, **Volunteers**, and **Authorized Coordinators** with JWT + bcrypt authentication.
- **Privacy-First Verification**: Uses coordinator-reviewed `verificationStatus` (`pending`, `verified`, `rejected`) without collecting government ID numbers or ID photographs.
- **Food Safety & Expiry Gates**: Captures preparation time, expiry time, quantity/unit, meal packets, pickup instructions, and allergens; blocks expired batches from claims, routing, and pickup.
- **Interactive Community Map (`CommunityMap.jsx`)**: OpenStreetMap + React Leaflet map on `/community` displaying NGOs, community distribution areas, and public commercial pickup points via GeoJSON `2dsphere` APIs (`/api/locations/ngos`, `/api/locations/communities`, `/api/locations/nearby`).
- **Ask Robin Assistant (`AskRobin.jsx`)**: Floating rule-based FAQ assistant mounted globally with auth-aware quick-action route navigation.
- **Dual Database Mode**: Uses **MongoDB Atlas** (`MONGO_URI`) for persistent/production deployments and explicit development-only in-memory MongoDB (`USE_IN_MEMORY_DB=true`) for zero-install local demos.

## Technology Stack

- **Frontend**: React 18, Vite 7, Tailwind CSS 3, React Router 7, React Leaflet, Leaflet, Axios, Lucide React
- **Backend**: Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Cloudinary (optional), Helmet, CORS
- **Database**: MongoDB Atlas (`2dsphere` GeoJSON indexes) + `mongodb-memory-server` (dev/test only)
- **Deployment**: Vercel (frontend), Render (backend), Docker / Docker Compose blueprints

## Local Setup Commands

```bash
# 1. Install dependencies
npm --prefix server install
npm --prefix client install

# 2. Option A — Run with MongoDB Atlas (set MONGO_URI in server/.env first)
npm run seed
npm run dev:server
npm run dev:client

# 2. Option B — Explicit development-only in-memory MongoDB + Bhopal demo data
npm --prefix server run start:memory
npm run dev:client

# 3. Build frontend for production
npm run build:client

# 4. Run backend test suite
npm run test:server
```

### Public Demo Accounts (Bhopal Demo — Password: `Password123!`)
- **Donors**: `donor1@annsetu.demo`, `donor2@annsetu.demo`
- **Partner NGOs**: `ngo1@annsetu.demo`, `ngo2@annsetu.demo`
- **Volunteers**: `volunteer1@annsetu.demo`, `volunteer2@annsetu.demo`
*(Default privileged coordinator credentials are rotated/disabled on the public deployment and provisioned privately.)*

## Team D

Built with love and purpose by **Team D** (*Hackathon Project 2026*):
- **Piyush Gupta**
- **Toshib Khan**
- **Chirag Katariya**

## Inspiration & Disclaimer

AnnSetu draws inspiration from **Robin Hood Army** ([https://robinhoodarmy.com/](https://robinhoodarmy.com/)) and its community-led approach to reducing food waste and fighting hunger.

*Disclaimer: AnnSetu is an independent hackathon project and is not officially affiliated with Robin Hood Army.*
