# TIME CAPSULE

**Your Life. Your Date. Your Universe.**

TIME CAPSULE is a digital space observatory that connects any date and place on Earth with verified historical, atmospheric, seismic, and astronomical context—alongside private user-saved time capsules in upcoming stages.

> **Current status:** **Stage 9 — Interactive Cosmos, Personality Characters, Life Visualization & Music Experience**
> Enter your date of birth (**DD-MM-YYYY** everywhere — manual masked input or custom calendar picker), optional **smart Birthplace autocomplete** (live Open-Meteo geocoding with exact coordinates), and optional Gender selector (filters Spirit Characters only), then click **Begin Your Journey**. No login, no registration, no Firebase, and no Name field.
>
> Key Stage 9 upgrades:
> - **Smart Birthplace Autocomplete** — Live debounced suggestions with Indian city prioritization, highlighted matching text, keyboard navigation (`Arrow` / `Enter` / `Escape`), clear button, and exact coordinate passing for sunrise/sunset & weather.
> - **Interactive 3D Solar System right after the Moon reveal** — **`EXPLORE YOUR SOLAR SYSTEM`** with Sun + all 8 planets at real `astronomy-engine` positions, friendly plain-English facts (distance, diameter, year length, known moons, fun fact), smooth planet zoom, `Reset View`, `Slow / Normal / Fast` speeds, `Reset speed`, and clear non-to-scale labelling.
> - **Upgraded Life in Numbers** — Dedicated visual hero cards for **Estimated heartbeats** (pulsing heart + animated ECG pulse waveform) and **Estimated breaths** (expanding concentric breathing rings), plus compact elapsed-time cards.
> - **Legal Song Playback** — **`Songs from {year}`** powered by Apple Music / iTunes official 30-second previews (Indian Hindi/Telugu/Tamil prioritized first, then International), single active `<audio>` instance, Play/Pause, progress bar, album artwork, official song links, and zero autoplay.
> - **Gender-Aware Movie & Novel Spirit Characters** — 16 recognizable named characters (**8 Male**, **8 Female**, **Mixed** for `Prefer not to say` / omitted), non-repeating shuffle pool per gender, verified public-domain portraits and original theme-inspired editorial artwork, and `"Discover Another Character"`. Spirit Animals remain strictly gender-independent.

---

## Project Structure

```text
TIME-CAPSULE/
├── .agents/skills/    # 38 verified workspace Agent Skills
├── AGENTS.md          # Engineering guide & stage roadmap
├── client/            # React 19 + TypeScript + Vite + Tailwind CSS v4 frontend
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── styles/
│   │   └── types/
│   ├── .env.example
│   └── vite.config.ts
└── server/            # Node.js + Express 5 + TypeScript backend
    ├── src/
    │   ├── config/
    │   ├── middleware/
    │   └── routes/
    ├── .env.example
    └── tsconfig.json
```

---

## Prerequisites

- **Node.js** 20+ (verified with `v26.13.0`)
- **npm** 10+ (verified with `11.20.0`)
- Windows PowerShell 5.1+ (or any POSIX shell)

---

## Local Setup (Windows PowerShell)

### 1. Configure environment files (optional for local dev)

```powershell
Copy-Item .\server\.env.example .\server\.env
Copy-Item .\client\.env.example .\client\.env
```

By default:
- Backend listens on `http://localhost:4000` with `CORS_ORIGIN=http://localhost:5173`.
- Frontend runs on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:4000`.

### 2. Install dependencies

Run in two steps from the `TIME-CAPSULE` root folder:

```powershell
npm --prefix .\server install
npm --prefix .\client install
```

---

## Running Locally

Open two PowerShell terminals in the `TIME-CAPSULE` root folder:

**Terminal 1 — Backend API**

```powershell
npm --prefix .\server run dev
```

Verify the health endpoint:

```powershell
Invoke-RestMethod http://localhost:4000/api/health
```

Expected response shape:

```json
{
  "status": "ok",
  "service": "time-capsule-api",
  "version": "0.1.0",
  "stage": 1,
  "environment": "development",
  "timestamp": "2026-12-25T...",
  "uptimeSeconds": 12
}
```

**Terminal 2 — Frontend**

```powershell
npm --prefix .\client run dev
```

Open `http://localhost:5173` in your browser.

---

## Type Checking & Production Builds

```powershell
# Backend
npm --prefix .\server run typecheck
npm --prefix .\server run build

# Frontend tests, typecheck & build
npm --prefix .\client test
npm --prefix .\client run typecheck
npm --prefix .\client run build
```

To run the compiled backend:

```powershell
npm --prefix .\server start
```

---

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns backend status, service name, version, stage, environment, timestamp, and uptime. |
| `GET` | `/api/v1/geocode?q=...` | Resolves arbitrary city names via Open-Meteo Geocoding API. |
| `GET` | `/api/v1/weather?date=YYYY-MM-DD&lat=...&lon=...` | Historical daily ERA5 reanalysis weather estimates via Open-Meteo Archive API (1940+). |
| `GET` | `/api/v1/nasa?date=YYYY-MM-DD` | NASA APOD (1995-06-16+) plus NASA Image & Video Library archive imagery. |
| `GET` | `/api/v1/history?date=YYYY-MM-DD` | Wikimedia On This Day events, science/space highlights, births, and deaths. |
| `GET` | `/api/v1/birthday-discovery?date=YYYY-MM-DD` | Stage 8 India-first day/month (`MM-DD`) discovery: separate `indiaEvents` & `worldEvents` timelines, `indianBirthdays` & `internationalBirthdays` (any year), official Indian National Calendar (`Saka Era`), and verified fixed-date observances. |
| `GET` | `/api/v1/music?year=YYYY` | Curated & live-resolved Indian (Hindi/Telugu/Tamil) and International songs via Apple iTunes Search API with official 30-second previews, album artwork, and Apple Music links. |
| `GET` | `/api/v1/year-profile?date=YYYY-MM-DD` | World Bank global (`WLD`) & India (`IND`) population (1960+), Wikipedia `{year} in India` incumbents & milestones, world highlights, and `featuredMovies`. |
| `GET` | `/api/v1/wiki-image?title=...` | Licensed Wikimedia Commons / Wikipedia REST thumbnails (`640px`) with 7-day caching and HTTPS URL sanitization (powers Spirit Animals & public-domain Spirit Characters). |
| `GET` | `/api/v1/earthquakes?date=YYYY-MM-DD[&lat=...&lon=...&radiusKm=...&minMagnitude=...]` | Legacy/unused in redesigned primary UI (kept intact on backend). |

All `/api/v1/*` endpoints enforce Zod validation, request timeouts, bounded retries, rate limiting, and in-memory TTL caching (`X-Cache: FRESH-MISS | HIT | STALE`).

Server-only environment variables (`server/.env`):
- `NASA_API_KEY` *(optional, defaults to `DEMO_KEY`; register free at https://api.nasa.gov)*
- `WIKIMEDIA_USER_AGENT` *(descriptive contact header required by Wikimedia policy)*
- `EXTERNAL_API_TIMEOUT_MS`, `CACHE_TTL_HISTORICAL_MS`, `CACHE_TTL_RECENT_MS`

Backend tests:

```powershell
npm --prefix .\server test
```

---

## Roadmap

1. **Stage 0** — Environment & Agent Skills setup *(Done)*
2. **Stage 1** — Scaffolding & Foundation *(Done)*
3. **Stage 2** — Expanded Design System & Shell
4. **Stage 3** — External API Proxy Layer (NASA, Open-Meteo, Wikimedia, USGS)
5. **Stage 4** — Interactive 3D Solar System (Three.js / React Three Fiber)
6. **Stage 5** — Geospatial Map & Data Visualizations (Leaflet & OpenStreetMap)
7. **Stage 6** — Firebase Authentication & Personal Time Capsules
8. **Stage 7** — Polish, SEO, Accessibility & Performance
9. **Stage 8** — Playwright E2E Testing & Deployment (Vercel + Render)
