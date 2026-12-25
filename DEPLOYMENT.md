# TIME CAPSULE — Production Deployment Guide

TIME CAPSULE is a lightweight, public, account-free web application consisting of:
- **Frontend (`client/`)**: React 19 + TypeScript + Vite static SPA deployed on **Vercel**.
- **Backend (`server/`)**: Node.js + Express 5 + TypeScript read-only API deployed on **Render**.

There is **no login, registration, Firebase, database, payment system, or tracking**.

---

## Pre-Deployment Checklist

1. **Initialize Git & Push to GitHub** *(Required — this folder is not yet a Git repository)*:
   ```powershell
   git init
   git add .
   git commit -m "chore: initial TIME CAPSULE release (Stages 1-9)"
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git branch -M main
   git push -u origin main
   ```
   Confirm `.env` files are **not** committed (`.gitignore` already excludes `.env`, `.env.local`, `.env.*.local`, `dist/`, and `node_modules/`).
2. **Get a Free NASA API Key**: Register at https://api.nasa.gov (do **not** rely on `DEMO_KEY` in production, as its hourly IP quota is heavily restricted).

---

## Deployment Order

Deploy **Render (backend) FIRST**, then **Vercel (frontend)**, then update **`CORS_ORIGIN`** on Render with your live Vercel URL.

1. Deploy `server/` to Render → copy `https://<your-api>.onrender.com`.
2. Deploy `client/` to Vercel with `VITE_API_BASE_URL=https://<your-api>.onrender.com` → copy `https://<your-site>.vercel.app`.
3. Update Render's `CORS_ORIGIN` to `https://<your-site>.vercel.app` (no trailing slash needed, though trailing slashes are also normalized safely). Render auto-restarts with the updated origin.

---

## 1. Render Setup (Backend API)

A ready-to-use Blueprint is provided at [render.yaml](./render.yaml). You can create a **Blueprint** from your GitHub repo or configure a **Web Service** manually:

| Setting | Value |
| --- | --- |
| **Root Directory** | `server` |
| **Runtime** | Node (`NODE_VERSION=22`, `engines.node >=20`) |
| **Build Command** | `npm ci --include=dev && npm run build` |
| **Start Command** | `npm start` *(runs `node dist/index.js`)* |
| **Health Check Path** | `/api/health` |

> **Why `--include=dev` matters:** When `NODE_ENV=production` is set, plain `npm ci` skips `devDependencies` (`typescript`, `@types/*`), which would fail `tsc -p tsconfig.json`. Keeping `--include=dev` guarantees clean builds on Render.

### Render Environment Variables

Configure these in **Render Dashboard → Service → Environment**:

| Variable | Required | Example / Default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | `production` | Enables production error logging (no raw stack dumps) and startup warnings. |
| `NODE_VERSION` | Yes | `22` | Ensures Node 22 LTS runtime. |
| `CORS_ORIGIN` | **Yes** | `https://<your-site>.vercel.app` | Comma-separated exact allowed frontend origin(s) (`GET` & `OPTIONS` only). |
| `NASA_API_KEY` | **Yes** *(strongly recommended)* | `<your-nasa-key>` | Server-only key for NASA APOD. Never expose to frontend. |
| `WIKIMEDIA_USER_AGENT` | Recommended | `TimeCapsuleApp/1.3 (https://<your-site>.vercel.app; contact@yourdomain.com)` | Required descriptive header for Wikimedia APIs. |
| `EXTERNAL_API_TIMEOUT_MS` | Optional | `8000` | Default upstream timeout in ms (`birthday-discovery` uses `14000ms` for the ~2 MB OTD feed). |
| `CACHE_TTL_HISTORICAL_MS` | Optional | `86400000` | 24-hour TTL for historical responses. |
| `CACHE_TTL_RECENT_MS` | Optional | `900000` | 15-minute TTL for recent/geocoding responses. |

**Health-Check URL:** `https://<your-api>.onrender.com/api/health`  
Expected JSON: `{"status":"ok","service":"time-capsule-api","version":"1.3.0","stage":9,...}`

**Reverse Proxy & Rate Limiting:** Express sets `app.set('trust proxy', 1)` so `express-rate-limit` (`120` req/min per IP) tracks real visitor IPs behind Render's proxy.

---

## 2. Vercel Setup (Frontend SPA)

A ready-to-use config is provided at [client/vercel.json](./client/vercel.json) (includes SPA rewrite `/(.*) -> /index.html`, security headers, `Permissions-Policy`, and immutable caching for `/assets/*` and `/art/*`).

Import your GitHub repository in **Vercel → Add New Project**:

| Setting | Value |
| --- | --- |
| **Framework Preset** | Vite |
| **Root Directory** | `client` |
| **Build Command** | `npm run build` *(runs `tsc -b && vite build`)* |
| **Output Directory** | `dist` |

### Vercel Environment Variables

Configure in **Vercel Dashboard → Project → Settings → Environment Variables**:

| Variable | Required | Value | Purpose |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | **Yes** | `https://<your-api>.onrender.com` | Public HTTPS backend URL (no trailing slash needed; stripped automatically). |

> **Never** put `NASA_API_KEY` or any secret in a `VITE_*` variable.

---

## 3. Post-Deployment Verification Steps

1. **Backend Health**: Open `https://<your-api>.onrender.com/api/health` → expect HTTP `200`, `"status": "ok"`, `"stage": 9`.
2. **CORS Check**: From browser DevTools on `https://<your-site>.vercel.app`, submit `25-12-2006` + `Guntur, Andhra Pradesh, India` → confirm `/api/v1/*` requests return HTTP `200` with `Access-Control-Allow-Origin: https://<your-site>.vercel.app`.
3. **Unknown Origin Rejection**:
   ```powershell
   Invoke-WebRequest "https://<your-api>.onrender.com/api/health" -Headers @{ Origin = "https://evil.example.com" } -UseBasicParsing
   ```
   Confirm `Access-Control-Allow-Origin` is **absent**.
4. **Security Headers**: Confirm responses include `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Strict-Transport-Security`, with no `X-Powered-By`.
5. **Core Visitor Journeys**:
   - Birthplace autocomplete (`Gun` → `Guntur, Andhra Pradesh, India`, `Hyd` → `Hyderabad, Telangana, India`).
   - Date validation (`12-25-2006` rejected; `29-02-2004` accepted).
   - Cinematic 5-scene journey + Moon phase reveal + **`EXPLORE YOUR SOLAR SYSTEM`** interactive 3D planets.
   - `YOUR LIFE IN NUMBERS` ECG heartbeat waveform & concentric breathing rings.
   - `INDIA ON YOUR BIRTHDAY`, `THE WORLD ON YOUR BIRTHDAY`, `YOU SHARE YOUR BIRTHDAY WITH...`, `THE YEAR YOU WERE BORN` (India | World), `YOUR BIRTHDAY IN INDIAN CULTURE` (`Saka Era`).
   - Song playback (`Play 30s preview` → `Pause preview`, no autoplay).
   - Gender-filtered movie/novel Spirit Characters (`Male`, `Female`, `Prefer not to say` mixed) and gender-independent Spirit Animals.
   - Direct page refresh on `https://<your-site>.vercel.app/` and any subpath (SPA fallback loads `index.html`, zero `404`).
   - Light & Dark theme toggle persists across reload; birthdate/birthplace/gender do **not** persist after reload.

---

## 4. Troubleshooting

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Render build fails with `tsc: not found` | `npm ci` skipped `devDependencies` under `NODE_ENV=production`. | Use `npm ci --include=dev && npm run build`. |
| Browser shows CORS error calling Render API | `CORS_ORIGIN` doesn't match the live Vercel domain (or preview URL). | Set exact `https://<your-site>.vercel.app` in Render `CORS_ORIGIN`. |
| First request after idle is slow (~30–50s) | Render free tier spins down after 15 minutes of inactivity. | Expected on free tier; upgrade to Starter plan for always-on latency. |
| NASA image falls back to NASA archive or notice | `DEMO_KEY` hourly quota exhausted (HTTP `429`) or APOD timeout. | Set a real free `NASA_API_KEY` from https://api.nasa.gov on Render. |
| `birthday-discovery` temporarily fails on first load | Wikimedia's ~2 MB On This Day JSON exceeded timeout briefly. | Retry; once fetched, it is cached in memory for 24 hours. |
| Subpath refresh returns `404` on Vercel | `client/vercel.json` missing or Vercel Root Directory not set to `client`. | Set Vercel Root Directory to `client` so `client/vercel.json` applies. |
| Multiple backend instances report inconsistent rate limits/cache | In-memory `TtlCache` and `MemoryStore` are per-process. | Safe for a single Render instance. Add a shared store (e.g., Redis) only if scaling horizontally. |
| `VITE_API_BASE_URL` changes not taking effect | Vite bakes `VITE_*` variables at build time. | Trigger a **Redeploy** in Vercel after changing env vars. |

---

## 5. Optional Future Playwright E2E Setup

Automated Playwright specs were not installed to keep dependencies lightweight. If you later want headless CI E2E tests:
```powershell
npm --prefix .\client install -D @playwright/test
npx --prefix .\client playwright install chromium
```
Run against `http://localhost:5173` (or your preview URL) covering date validation, autocomplete, Moon reveal, Solar System controls, music preview toggle, character gender pools, theme persistence, and mobile overflow.
