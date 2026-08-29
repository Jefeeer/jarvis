# JARVIS Backend

Node.js + Express + TypeScript API for the JARVIS dashboard. Serves live system
metrics, status, weather, and a JARVIS-style command engine on
`http://localhost:3000`. Run directly with `tsx` — no build step.

## Install

```bash
cd backend
npm install
```

## Run

```bash
npm run dev     # tsx watch — reloads on change
npm start       # tsx — production-style single run
npm test        # vitest + supertest API tests
```

Server logs `JARVIS backend listening on http://localhost:3000` when ready.

## Environment

Copy `.env.example` → `.env` (optional; sensible defaults apply if absent).

| Var                  | Default                | Purpose                                             |
| -------------------- | ---------------------- | --------------------------------------------------- |
| `PORT`               | `3000`                 | Listen port.                                        |
| `CORS_ORIGIN`        | `http://localhost:5173`| Allowed frontend origin (Vite dev server).          |
| `OPENWEATHER_API_KEY`| _(empty)_              | If set, enables a real weather provider (see below).|
| `WEATHER_LOCATION`   | `Quezon City,PH`       | Location for weather lookups.                        |

Do **not** commit a real `.env` with secrets — only `.env.example` is tracked.

## Endpoints

All routes are under `/api`. Content-Type is `application/json`.

| Method | Path           | Description                                              |
| ------ | -------------- | ------------------------------------------------------- |
| GET    | `/api/health`  | Liveness: `{ status, service, timestamp }`.             |
| GET    | `/api/system`  | Live CPU / memory / disk / load (integers 0–100).       |
| GET    | `/api/status`  | Uptime (s), sessions, commands counter, assistantState. |
| GET    | `/api/weather` | Weather (demo values by default).                       |
| POST   | `/api/chat`    | `{ message }` → `{ reply, timestamp, state }`.          |
| POST   | `/api/command` | `{ command }` → `{ success, command, result, timestamp }`. |

`POST /api/chat` and `POST /api/command` both increment the `commands` counter
surfaced by `/api/status`. Empty/blank `message` or `command` returns `400`
with `{ "error": "message is required" }` / `{ "error": "command is required" }`.
Unknown routes return `404 { "error": "Not found" }`. Server errors return
`500 { "error": "Internal server error" }` with no stack trace leaked (logged
server-side only).

See `../API-CONTRACT.md` for exact response shapes — this backend matches it.

### Command engine

Recognizes: `hello`, `who are you`, `system status`, `cpu usage`,
`memory usage`, `disk usage`, `weather`, `time`, `date`, `uptime`, `help`,
`clear`. Unknown input gets a friendly fallback. `system status`, `cpu`,
`memory`, and `disk` replies pull **live** numbers from the system service.

## Architecture

```
src/
├── config.ts          # loads dotenv (side effect) + PORT / CORS_ORIGIN
├── server.ts          # entrypoint: creates app, listens
├── app.ts             # createApp(): cors, json, routes, 404 + error handler
├── routes/index.ts    # wires /api routes to controllers
├── controllers/       # thin request handlers per resource
├── services/
│   ├── systemService.ts     # systeminformation → /api/system shape (safe fallbacks)
│   ├── statusService.ts     # uptime, sessions, commands counter, assistantState
│   ├── weatherService.ts    # demo weather; OpenWeather pluggable via env
│   └── assistantService.ts  # command engine (intent table → reply)
└── utils/
    ├── asyncHandler.ts      # forwards async errors to Express error handler
    └── loadLabel.ts         # 0–100 → "Low" | "Moderate" | "High"
```

- **`config.ts` is imported first** (by `server.ts` and `app.ts`) so `dotenv`
  runs before any service reads `process.env` at module load.
- **`createApp()`** is exported separately from the listener so tests drive the
  app in-process via supertest without binding a port.
- **Services are provider-swappable**: the weather service falls through to a
  demo reading and has a clearly marked TODO where a real OpenWeather fetch
  plugs in when `OPENWEATHER_API_KEY` is set. The assistant engine is an intent
  table behind `resolveCommand()` / `chat()`, so an LLM backend can replace it
  without touching routes or controllers.
- **`systemService` never 500s**: each metric (CPU, memory, disk) is fetched
  independently and falls back to sensible mock numbers if a sensor is
  unavailable (common in VMs/containers).

## Limitations

- **Weather is a demo value** by default. Real OpenWeather fetch is stubbed with
  a TODO; set `OPENWEATHER_API_KEY` and wire the fetch to go live.
- **State is in-memory**: `commands` counter and `assistantState` reset on
  restart; `sessions` is fixed at `1`. No database.
- **No `/api/telemetry` (SSE)**: intentionally skipped — the frontend polls
  `/api/system` and `/api/status` every 5s per the contract, so a push stream
  adds risk for no benefit here.
- **No auth / rate limiting**: local-dev only, not hardened for public exposure.
```
