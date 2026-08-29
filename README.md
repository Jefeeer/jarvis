# J.A.R.V.I.S

A futuristic AI-assistant **command center** dashboard — a dark sci-fi control room with live system telemetry, weather, a local camera panel, uptime stats, an animated "brain" core, and a conversational assistant. Built as a real, functional full-stack app (React + Vite frontend, Node + Express backend), not a static mockup.

![status](https://img.shields.io/badge/status-working-brightgreen) ![frontend](https://img.shields.io/badge/frontend-React%20%2B%20Vite%20%2B%20TS-magenta) ![backend](https://img.shields.io/badge/backend-Express%20%2B%20TS-cyan)

---

## Overview

The interface is a three-column command center:

- **Left** — system widgets: CPU/RAM/Disk stats, weather, local camera, uptime & system load.
- **Center** — the animated **J.A.R.V.I.S core**: a fiery amber/gold energy "brain" (canvas particle field, radial spokes, a hot vortex core, and orbital ring arcs) whose animation changes with the assistant's state, plus Camera / Microphone / Text controls.
- **Right** — the conversation panel: chat with JARVIS, with timestamps, clear, and export.

A top header shows the JARVIS logo, online status, live local clock/date, and current weather.

## Features

- **Live system telemetry** — real CPU, memory, and disk usage via `systeminformation`, polled every 5s.
- **Weather widget** — temperature, condition, humidity, wind, feels-like (demo data by default; real OpenWeather pluggable via env).
- **Animated core** — six visual states: `idle · listening · thinking · speaking · offline · error`; respects `prefers-reduced-motion`.
- **Conversational assistant** — a lightweight command engine (system status, cpu/memory/disk, weather, time, date, uptime, help, and more), architected so an LLM provider can be dropped in later without touching the route.
- **Camera panel** — local `getUserMedia` preview only; camera frames are **never** sent to the backend.
- **Voice** — browser SpeechRecognition for voice input and optional SpeechSynthesis for spoken replies, with graceful fallback when unsupported.
- **Resilient UI** — if the backend is down, the app shows "backend offline" and keeps working instead of crashing.
- **Responsive** — 3-column desktop → reflowed tablet → stacked mobile.

## Architecture

```
Browser (React/Vite :5173)
  └─ src/services/api.ts  ── single typed HTTP layer (VITE_API_URL) ──▶  Express API (:3000)
        polling hooks (5s system/status, 60s weather)                     ├─ /api/health
        assistant state machine (idle→thinking→speaking→idle)             ├─ /api/system   (systeminformation)
                                                                          ├─ /api/status   (uptime/sessions/commands)
                                                                          ├─ /api/weather  (weatherService, mock→real)
                                                                          ├─ /api/chat     (assistantService engine)
                                                                          └─ /api/command
```

- **Contract-first:** `API-CONTRACT.md` is the single source of truth for every endpoint shape; frontend and backend both build against it.
- **Frontend** centralizes all network access in `src/services/api.ts` — no scattered `fetch()`. Polling via `usePolling`, clock via `useClock`, voice via `useSpeech`.
- **Backend** is layered: `routes → controllers → services`. Assistant logic lives in `services/assistantService.ts`, isolated behind the `/api/chat` route so an LLM can replace it later.

## Technology Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19, Vite, TypeScript, CSS Modules, lucide-react, Canvas 2D, Web Speech API, MediaDevices API |
| Backend | Node.js, Express, TypeScript (via `tsx`), `systeminformation`, `cors`, `dotenv` |
| Testing | Vitest + Supertest (backend), Vite/tsc build gate (frontend), manual test plan |
| Tooling | `concurrently` (root one-command dev) |

## Project Structure

```
jarvis/
├── API-CONTRACT.md            # shared frontend/backend interface (source of truth)
├── package.json               # root: `npm run dev` starts both via concurrently
├── frontend/                  # React + Vite + TS dashboard
│   └── src/
│       ├── components/        # Header, SystemStats, WeatherWidget, CameraWidget,
│       │                      # SystemUptime, JarvisCore, JarvisControls,
│       │                      # ConversationPanel, MessageBubble, StatusBadge, ProgressBar
│       ├── hooks/             # usePolling, useClock, useSpeech
│       ├── services/api.ts    # single typed API layer
│       └── types.ts
├── backend/                   # Express + TS API
│   └── src/
│       ├── server.ts app.ts config.ts
│       ├── routes/ controllers/ utils/
│       └── services/          # systemService, statusService, weatherService, assistantService
├── tests/                     # test-plan.md (+ smoke checks)
└── docs/                      # CORE-VISUAL.md, build-summary.md, test-report.md
```

## Installation

Requires **Node.js 18+** (Node 24 LTS recommended).

```bash
# from the repo root
npm install            # root launcher (concurrently)
npm run install:all    # installs backend + frontend deps
```

## Environment Setup

Backend (`backend/.env`, optional — sensible defaults exist). Copy the example:

```bash
cp backend/.env.example backend/.env
```

```ini
PORT=3000
CORS_ORIGIN=http://localhost:5173
OPENWEATHER_API_KEY=          # optional — leave blank for demo weather
WEATHER_LOCATION=Quezon City,PH
```

Frontend (`frontend/.env`, already created):

```ini
VITE_API_URL=http://localhost:3000
```

## Running the Development Environment

One command from the repo root starts **both** servers:

```bash
npm run dev
```

- Frontend → http://localhost:5173
- Backend  → http://localhost:3000

Or run them separately:

```bash
npm --prefix backend run dev     # tsx watch, :3000
npm --prefix frontend run dev    # vite, :5173
```

## API Endpoints

All under `http://localhost:3000/api` — full shapes in `API-CONTRACT.md`.

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/health` | Liveness — `{status, service, timestamp}` |
| GET | `/api/system` | CPU / memory / disk / load (live metrics) |
| GET | `/api/status` | uptime, sessions, commands, assistantState |
| GET | `/api/weather` | temp, location, condition, icon, humidity, wind, feels-like |
| POST | `/api/chat` | `{message}` → `{reply, timestamp, state}` (increments commands) |
| POST | `/api/command` | `{command}` → `{success, command, result, timestamp}` |

Errors are `{ "error": "..." }` — 400 (validation), 404 (unknown route), 500 (no stack traces leaked).

## Voice Features

- **Input:** the Microphone button uses the browser **SpeechRecognition** API (Chromium-based browsers). Recognized speech is submitted to the conversation. Where unsupported (Firefox/Safari), the button is disabled with a tooltip — voice is never required to use the app.
- **Output:** an optional **SpeechSynthesis** toggle speaks JARVIS replies aloud. **Off by default**; toggle via the control or Settings.

## Camera Permissions

The Camera panel uses `navigator.mediaDevices.getUserMedia()` for a **local preview only**. On first Start the browser prompts for permission. Permission-denied, no-camera, and unsupported-browser cases each show a clear message. **Camera frames are never transmitted to the backend or anywhere else.**

## Testing

```bash
npm --prefix backend test     # vitest + supertest API tests
npm --prefix frontend run build   # tsc + vite build (type/compile gate)
```

- Test plan: `tests/test-plan.md` (82 cases across 12 sections).
- QA report: `docs/test-report.md`.

## Known Limitations

- Weather returns demo data unless `OPENWEATHER_API_KEY` is set (real fetch stubbed with a TODO).
- Backend state (commands counter, assistant state) is in-memory and resets on restart; sessions is fixed at 1. No database.
- The assistant is a rule-based command engine, not yet a real LLM (integration point is ready — see `docs/build-summary.md`).
- Real-time telemetry uses 5s polling; SSE/WebSocket was intentionally skipped for reliability.
- Web Speech APIs are Chromium-centric; other browsers fall back gracefully.

## Future Improvements

- Drop a real LLM into `assistantService` (see `docs/build-summary.md` → "future LLM integration").
- Wire a live OpenWeather (or similar) provider.
- Persist sessions/commands and add multi-session support.
- Optional SSE/WebSocket telemetry stream.
- Add frontend component tests (React Testing Library) alongside the build gate.
```
