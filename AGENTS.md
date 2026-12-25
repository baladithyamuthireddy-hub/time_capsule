# TIME CAPSULE — Agent Engineering Guide (`AGENTS.md`)

> Workspace root instructions for AI coding agents working on **TIME CAPSULE**.
> Keep all work scoped to this repository. Do not skip verification, weaken security, or invent unverified API fields.

---

## 1. Product Vision & Core Functionality

**TIME CAPSULE** is a premium, cinematic interactive web application that lets users explore any moment in time and place on Earth and across the solar system—combining real-time and historical Earth data, astronomical context, atmospheric visuals, and user-saved personal time capsules.

Core capabilities:
1. **Interactive 3D Solar System & Celestial Stage** — Explore planetary positions, orbital paths, lighting, and smooth camera transitions rendered in real time with Three.js / React Three Fiber.
2. **Time & Space Explorer** — Jump to a date, era, and geographic coordinate to inspect curated historical milestones (Wikimedia), seismic events (USGS), historical/live weather conditions (Open-Meteo), and space/astronomy imagery & telemetry (NASA).
3. **Geospatial Map Explorer** — Interactive 2D maps built with Leaflet and OpenStreetMap showing event locations, seismic activity markers, clustering, and popups.
4. **Personal Time Capsules** — Authenticated users can compose, seal (with optional future unlock dates), browse, edit, and revisit saved capsules backed by Firebase Authentication and Cloud Firestore.
5. **Data Visualizations** — Clean, readable charts and timelines for weather trends, seismic magnitude/frequency, and astronomical metrics.
6. **Editorial Storytelling & Sharing** — Cinematic reveals, scroll-linked motion, deep-linked URL state for shareable moments, SEO metadata, and OpenGraph previews.

---

## 2. Technology Stack & Architecture

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript (strict), Vite |
| Styling | Tailwind CSS (utility-first, CSS-first design tokens) |
| Motion | Framer Motion (`motion/react` or `framer-motion`) |
| Icons | Lucide React |
| 3D Graphics | Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei` (when needed) |
| Maps | Leaflet + OpenStreetMap tiles (free, attributed) |
| Data Viz | D3 / SVG (custom charts) or lightweight typed charting library |
| Backend | Node.js + Express.js + TypeScript |
| Auth & Database | Firebase Authentication + Cloud Firestore |
| External APIs | NASA, Open-Meteo, Wikimedia, USGS |
| Testing | Playwright (TypeScript E2E) + unit/integration tests |
| Deployment | Vercel (frontend) + Render (Node/Express backend) |

### Architecture Boundary
- **Frontend (`client/` or `src/`)**: Renders UI, 3D scenes, Leaflet maps, client-side Firebase Auth, and reads public/cached data strictly through the backend proxy when API keys, CORS, rate limits, or aggregation are involved.
- **Backend (`server/`)**: Express REST API (`GET /api/v1/...`) acting as the secure facade for NASA, Open-Meteo, Wikimedia, and USGS—handling request validation, caching, retries, rate limiting, response normalization, and Firebase Admin ID-token verification for protected endpoints.
- **Firebase (`firestore.rules`, `firestore.indexes.json`)**: Client reads/writes to user-owned capsules enforce strict least-privilege Firestore Security Rules. Never rely solely on client-side checks.

---

## 3. Recommended Folder Structure

```text
TIME-CAPSULE/
├── .agents/skills/          # Installed workspace Agent Skills (38 verified skills)
├── AGENTS.md                # This file
├── client/                  # React + TypeScript + Vite frontend (Vercel)
│   ├── public/              # Static assets, textures, icons, robots.txt
│   └── src/
│       ├── app/             # App shell, router, providers, error boundaries
│       ├── components/      # Reusable UI primitives (compound patterns, accessible)
│       ├── features/        # Domain modules (solar-system, map, capsules, explorer, weather, auth)
│       ├── hooks/           # Shared React hooks
│       ├── lib/             # Firebase client init, API client, formatters, constants
│       ├── styles/          # Tailwind entry, design tokens, font setup
│       ├── types/           # Strict shared TypeScript interfaces & DTOs
│       └── main.tsx
├── server/                  # Node.js + Express + TypeScript backend (Render)
│   └── src/
│       ├── config/          # Validated env config (fail fast on missing required vars)
│       ├── routes/          # Express route definitions (/api/v1/*)
│       ├── controllers/     # HTTP handlers (thin; delegate to services)
│       ├── services/        # NASA, Open-Meteo, Wikimedia, USGS & cache services
│       ├── middleware/      # Auth verification, validation, rate limit, helmet, error handler
│       ├── schemas/         # Runtime input validation schemas
│       └── index.ts
├── tests/                   # Playwright E2E and API integration tests
├── firestore.rules          # Cloud Firestore Security Rules
├── firestore.indexes.json   # Firestore composite indexes
├── render.yaml              # Render Blueprint (backend IaC)
└── vercel.json              # Vercel config (SPA rewrites, headers)
```

---

## 4. Premium Cinematic Design Requirements

Activate `frontend-design`, `better-motion`, `gsap-framer-scroll-animation`, `web-design-guidelines`, and `accessibility` when designing or polishing UI.

- **Aesthetic Direction**: Deep-space observatory meets editorial time archive—intentional, atmospheric, and refined. Avoid generic SaaS templates, uniform card grids, default purple/blue gradients, or visual clutter.
- **Typography**: Deliberate display + readable body/mono pairing with strong hierarchy, tabular numerals (`tabular-nums`) for dates, coordinates, magnitudes, and telemetry.
- **Color System**: Define semantic CSS tokens (surfaces, muted borders, primary text, focal accent, alert/seismic scales) with WCAG AA+ contrast in dark/cinematic themes. Never use color as the sole indicator of meaning.
- **Motion Choreography**:
  - Prefer crisp, purposeful Framer Motion transitions (`ease-out` / duration-based springs with `bounce: 0`).
  - Keep frequent interactions fast (`<= 150ms`); reserve expressive choreography for hero arrival, time jumps, and capsule sealing/unsealing.
  - Always respect `prefers-reduced-motion` across CSS, Framer Motion (`MotionConfig reducedMotion="user"`), and 3D scenes.
- **3D Craft**:
  - Use physically credible solar lighting, subtle rim light, atmospheric shaders, selective bloom, and smooth damped camera controls.
  - Always render gracefully on low-powered GPUs and provide a lightweight fallback or pause state when the WebGL context is lost or unavailable.
- **Responsive Design**: Design desktop widescreen and mobile portrait as first-class layouts. Keep map/3D touch gestures from trapping page scroll.

---

## 5. Coding Standards

- **TypeScript Strictness**: Enable `strict: true` (including `noUncheckedIndexedAccess` where practical). Avoid `any`; use `unknown` + narrowing or runtime validation at API boundaries.
- **React & Composition**: Prefer small, focused functional components and compound component patterns over boolean-prop sprawl (`vercel-composition-patterns`, `vercel-react-best-practices`).
- **Tailwind CSS**: Use complete, statically discoverable utility classes and semantic design tokens (`tailwind-design-system`). Avoid ad-hoc inline styles except dynamic coordinates/transforms/CSS variables.
- **Three.js / R3F**: Drive animations via frame-rate independent delta time (`useFrame((_, delta) => ...)`). Never allocate geometries/materials/vectors inside `useFrame`. Always dispose of resources on unmount.
- **Icons**: Use `lucide-react` consistently with accessible labels on icon-only controls.
- **Leaflet & OpenStreetMap Standards** (workspace convention):
  - Default to OpenStreetMap standard tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`) or verified free OSM-compatible basemaps—never require a paid API key like MapTiler by default.
  - Always include visible OpenStreetMap attribution (`© OpenStreetMap contributors`).
  - Respect Leaflet coordinate order `[latitude, longitude]` (explicitly convert from GeoJSON `[longitude, latitude]`).
  - Set explicit container height, `maxZoom`, and clean up map instances (`map.remove()`) on unmount.
  - Cluster dense markers (e.g., seismic swarms) and handle offline/failed tile states gracefully.
- **Errors & UX States**: Every async view must handle loading (intentional skeleton/orbital indicator), empty, stale/partial, and recoverable error states.

---

## 6. External API Integration Rules (NASA, Open-Meteo, Wikimedia, USGS)

- **Server-Side Proxy First**: Route keyed or rate-limited calls (especially NASA APIs) through the Express backend. Never expose private API keys in `VITE_*` client variables.
- **Attribution & Terms**: Preserve required attribution for NASA imagery, Open-Meteo data, Wikimedia content (with descriptive `User-Agent` header), and USGS earthquake feeds.
- **Caching & Rate Limits**:
  - Cache responses by normalized key (date + rounded coordinates + endpoint) with explicit TTLs (short TTL for live feeds, long TTL for historical dates).
  - Return stale-but-marked cached data when upstream APIs are degraded where safe.
  - Implement upstream timeouts, bounded exponential backoff on transient `429`/`5xx`, and outward rate limiting on Express routes.
- **Validation & Normalization**: Validate query params (ISO dates, latitude `-90..90`, longitude `-180..180`) and normalize external payloads into stable internal TypeScript DTOs before sending them to the client. Never pass raw unvalidated upstream HTML into the DOM (sanitize Wikimedia excerpts or render plain text).
- **Contract-First**: Define shared request/response types and consistent error shape `{ error: { code, message, details? } }` (`api-and-interface-design`).

---

## 7. Security & Performance Requirements

### Security (`security-and-hardening`, `security-review`, `firebase-security-rules-auditor`)
- Never commit `.env` files, Firebase service-account JSONs, or API keys. Maintain `.env.example` with placeholders only.
- Harden Express with `helmet`, strict allowlisted CORS origins (matching Vercel domains), request body size limits, rate limiting, and centralized error middleware that never leaks stack traces.
- Verify Firebase ID tokens server-side with Firebase Admin SDK on all protected backend endpoints.
- Enforce strict least-privilege `firestore.rules`: deny by default, validate schema/types/lengths, enforce `request.auth.uid` ownership, prevent privilege escalation, and protect sealed capsule `unlockAt` invariants where required.
- Run package audits (`npm audit`) before production releases.

### Performance (`core-web-vitals`, `performance`, `threejs-performance`, `vercel-react-best-practices`)
- Code-split heavy routes and components (`React.lazy` + `Suspense`)—especially the Three.js solar system, Leaflet maps, and chart modules.
- Optimize textures (compressed WebP/KTX2 where appropriate, sensible resolutions) and cap `dpr` (e.g., `[1, 2]`) in R3F `<Canvas>`.
- Use instancing for starfields/asteroids/dense markers to keep draw calls low.
- Protect Core Web Vitals: target LCP < 2.5s, INP < 200ms, CLS < 0.1. Reserve explicit dimensions for canvases, maps, images, and skeletons.
- Do not install heavy dependencies without verifying bundle impact and license.

---

## 8. Stage-by-Stage Development Approach

Follow these stages in order, verifying each stage before starting the next:

1. **Stage 0 — Environment & Skills Setup** *(Current Stage)*: Workspace skills installed in `.agents/skills/` and `AGENTS.md` finalized.
2. **Stage 1 — Scaffolding & Foundation**: Initialize `client/` (Vite + React + TS + Tailwind + Framer Motion + Lucide) and `server/` (Express + TS + Helmet + CORS + health route), linting, formatting, and `.env.example` files.
3. **Stage 2 — Design System & Cinematic Shell**: Semantic tokens, typography, navigation chrome, `MotionConfig`, error boundaries, SEO base metadata, and responsive layout shell.
4. **Stage 3 — External API Proxy Layer**: Normalized Express services for NASA, Open-Meteo, Wikimedia, and USGS with validation, caching, timeouts, rate limiting, and automated tests.
5. **Stage 4 — Interactive 3D Solar System**: R3F scene with planets, lighting, shaders, camera focus, orbital timeline sync, resource disposal, and WebGL fallback.
6. **Stage 5 — Geospatial Map & Data Visualizations**: Leaflet + OpenStreetMap explorer with clustering and popups, plus weather/seismic/astronomy visualizations synced with time & place state.
7. **Stage 6 — Firebase Auth & Personal Time Capsules**: Auth flows, Firestore schema & indexes, least-privilege `firestore.rules`, capsule create/seal/unlock/list/delete flows, and rules audit.
8. **Stage 7 — Polish, SEO, Accessibility & Performance**: OpenGraph/metadata, keyboard/screen-reader audit, reduced-motion checks, bundle splitting, and Core Web Vitals tuning.
9. **Stage 8 — Testing & Production Deployment**: Playwright E2E suite, security review, Vercel frontend deploy (`vercel.json`), Render backend deploy (`render.yaml`), and live smoke test.

---

## 9. Testing & Deployment Requirements

### Testing (`playwright-best-practices`, `webapp-testing`)
- Test critical user flows in TypeScript Playwright: initial load, date/location navigation, 3D scene canvas readiness/fallback, Leaflet map markers & popups, API error/empty states, auth flows, and capsule CRUD.
- Prefer accessible locators (`getByRole`, `getByLabel`, `getByText`) and web-first assertions—avoid arbitrary `waitForTimeout`.
- Verify responsive layouts across desktop and mobile viewports with zero console/page errors.

### Deployment (`deploy-to-vercel`, `render-deploy`, `render-blueprints`, `git-workflow-and-versioning`)
- **Frontend (Vercel)**: Configure `vercel.json` for SPA rewrites and security headers. Set `VITE_API_BASE_URL` and public Firebase web config as Vercel environment variables. Always verify via preview deployment before production.
- **Backend (Render)**: Define `render.yaml` Blueprint for the Express web service with health check (`/api/health`), Node build/start commands, and secrets configured only in the Render dashboard.
- **Git Hygiene**: Use small, focused commits on feature branches; never force-push main or commit build artifacts, secrets, or local scratch files.

---

## 10. Installed Workspace Skills (`.agents/skills/`)

38 verified skills are installed locally under `.agents/skills/`:
- **Design & UI**: `frontend-design`, `web-design-guidelines`, `accessibility`, `tailwind-design-system`
- **React & TypeScript**: `vercel-react-best-practices`, `vercel-composition-patterns`, `typescript-advanced-types`
- **3D & Motion**: `threejs-fundamentals`, `threejs-react-three-fiber`, `threejs-animation`, `threejs-materials`, `threejs-lighting`, `threejs-shaders`, `threejs-postprocessing`, `threejs-performance`, `better-motion`, `gsap-framer-scroll-animation`
- **Data Viz & Maps**: `data-visualization`, `d3-data-visualization`, `geospatial-and-cartographic-visualization`
- **Backend & APIs**: `nodejs-backend-patterns`, `api-and-interface-design`
- **Firebase**: `firebase-basics`, `firebase-auth-basics`, `firebase-firestore`, `firestore-rules-creation`, `firebase-security-rules-auditor`
- **Performance & SEO**: `core-web-vitals`, `performance`, `seo`
- **Security**: `security-and-hardening`, `security-review`
- **Testing & QA**: `playwright-best-practices`, `webapp-testing`
- **Deployment & Git**: `deploy-to-vercel`, `render-deploy`, `render-blueprints`, `git-workflow-and-versioning`
