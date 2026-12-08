# Setu — Autonomous Emergency Response & Logistics Swarm

> **Bridging supply and need, autonomously.**

Setu ("bridge" in Hindi/Telugu) is a full-stack MERN platform for autonomous disaster relief coordination. During floods and emergencies, Setu monitors live weather and fleet telemetry, locates regional supplies, computes hazard-aware delivery routes, and coordinates relief orders through 7 collaborating AI agents with human-in-the-loop oversight.

---

## Problem to Solution

| Disaster Logistics Challenge | Setu Solution |
| --- | --- |
| Delayed situational awareness during rapidly rising floods | **Weather Sentinel** polls Open-Meteo per operational zone, updates flood risk, and emits `HazardEvent` alerts via Socket.io. |
| Stranded vehicles and blocked bridges | **Fleet Tracker** + **Route Planner** score OSRM routes against active hazard polygons (with TTL cache & straight-line fallback) and auto-reroute deliveries around closures. |
| Unprioritized SOS requests | **Triage Agent** scores `NeedRequest`s (0–100) using children, elderly, medical urgency, isolation, and wait time; public no-login **SOS Form** is rate-limited and honeypot-protected. |
| Stockouts, expired rations, and cold-chain spoilage | **Inventory Scout** monitors regional depots (Supply Digital Twin) for `<72h` expiry, cold-chain temperature breaches, and low stock. |
| High-value procurement governance | **Procurement Agent** matches unmet needs to nearest online suppliers and gates orders above `APPROVAL_THRESHOLD_INR` for coordinator **Human-in-the-Loop Approval**. |
| Unverified or tampered operational records | **Orchestrator** coordinates dispatch + Gemini situation summaries (with deterministic fallback) and records every decision in a **SHA-256 hash-chained `AgentLog`**. |
| Last-mile connectivity blackouts & language barriers | **Driver PWA** queues Proof of Delivery offline and syncs when online; **i18next** supports English, Telugu, and Hindi. |

---

## Architecture

```mermaid
flowchart LR
  UI["React + Vite + Tailwind + Leaflet + PWA"] <-->|"REST /api/v1 & Socket.io"| API["Express 5 + Helmet + Zod + RBAC"]
  API --> Agents["7-Agent Swarm (node-cron + EventBus)"]
  Agents --> DB["MongoDB Atlas (2dsphere Indexes + Hash-Chained AgentLog)"]
  Agents --> Ext["Open-Meteo / OSRM / Gemini API (with Fallbacks)"]
```

- **Single Cloud Run Deployable:** In production (`NODE_ENV=production`), Express serves `frontend/dist` from the same origin so `httpOnly`, `Secure`, `SameSite=strict` cookies work seamlessly.
- **Security:** Argon2id password hashing, 15-min JWT access + 7-day rotating refresh cookies with reuse detection & family revocation, optional TOTP 2FA (`otplib` + `qrcode`) for `admin`/`coordinator`, 5-attempt account lockout, double-submit CSRF protection, Zod validation on all inputs, `express-mongo-sanitize`, rate limiting, and structured Cloud Logging JSON.

---

## Demo Logins

Run `npm run seed` to populate Hyderabad/Telangana zones, 6 suppliers, 108 inventory items, 10 vehicles, sample hazards, needs, and demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@setu.local` | `SetuDemo@2026` |
| Coordinator | `coordinator@setu.local` | `SetuDemo@2026` |
| Supplier | `supplier@setu.local` | `SetuDemo@2026` |
| Driver | `driver@setu.local` | `SetuDemo@2026` |
| Citizen | `citizen@setu.local` | `SetuDemo@2026` |

> **Note:** `npm run seed` refuses to run when `NODE_ENV=production` unless `--force` is explicitly passed.

---

## Local Setup & Scripts

### Prerequisites
- Node.js `v20+` and `npm`
- Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`

### Commands

```bash
npm install                                      # Install root concurrently
npm --prefix backend install                     # Install backend dependencies
npm --prefix frontend install                    # Install frontend dependencies
npm run seed                                     # Seed MongoDB with demo data
npm run dev                                      # Start backend (:5000) & frontend (:5173)
npm test                                         # Run all backend & frontend tests
npm run lint                                     # Run ESLint across both workspaces
npm run build                                    # Build frontend/dist
```

API documentation is available in [docs/openapi.json](docs/openapi.json).
