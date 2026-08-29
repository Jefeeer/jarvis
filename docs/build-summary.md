# J.A.R.V.I.S — Build Summary

How the system was built, the decisions behind it, and how the pieces fit together.

## What was built

A functional full-stack AI-assistant command center:

- A **React + Vite + TypeScript** dashboard (3-column command room) with live telemetry, weather, local camera, uptime/load, an animated core, and a conversational panel with voice.
- A **Node + Express + TypeScript** API serving real system metrics, weather, status, and a rule-based assistant engine.
- A **shared contract** (`API-CONTRACT.md`) that both sides implemented against, plus a QA test plan and report.

It was delivered by a small agent team: an orchestrator (architecture, contract, integration) and three specialists — Frontend Dev (`frontend/`), Backend Dev (`backend/`), and QA (`tests/`, `docs/`) — each owning a separate directory to avoid conflicts.

## Architecture decisions

- **Contract-first.** The single biggest risk in a split frontend/backend build is interface drift. Before any code, the orchestrator wrote `API-CONTRACT.md` (exact JSON shapes, ports, error format, enum values). Both devs built to it; the integration step confirmed zero drift.
- **Ports & config.** Backend `:3000`, frontend `:5173`, frontend reads `VITE_API_URL`. CORS on the backend is scoped to the frontend origin. One root `npm run dev` (via `concurrently`) starts both.
- **Polling over push.** The contract specifies 5s polling for `/api/system` and `/api/status` rather than SSE/WebSocket. This was a deliberate reliability-over-architecture choice; a push stream added failure modes for no real benefit at this scale. The backend keeps an SSE option open but ships without it.
- **TypeScript everywhere, no backend build step.** The backend runs via `tsx` (dev: `tsx watch`, prod: `tsx`), avoiding a compile step while keeping types. The frontend uses `tsc -b && vite build` as a type/compile gate.

## Frontend design decisions

- **Visual system.** Dark command room — near-black background, dark-navy panels, thin low-opacity **cyan** borders and accents, restrained glow, compact monospace HUD typography. High information density without clutter.
- **The core is the exception.** Per the user's supplied reference (`docs/CORE-VISUAL.md`), the center "brain" is a warm **amber/gold energy sphere**, not cyan: a Canvas 2D render with a radial bloom, spherically-shaded particle/node field (denser toward center), radial spokes/dendrites, a hot white-gold vortex, and SVG orbital ring arcs. The cyan HUD framing a warm energy brain is an intentional contrast.
- **Component library.** Reusable, single-purpose components: `Header, SystemStats, WeatherWidget, CameraWidget, SystemUptime, JarvisCore, JarvisControls, ConversationPanel, MessageBubble, StatusBadge, ProgressBar` — each with a scoped CSS module.
- **Centralized API layer.** All network access goes through `src/services/api.ts` (typed functions, `VITE_API_URL`, an 8s `AbortController` timeout, an `ApiError` with an `offline` flag, empty-body tolerance). No raw `fetch()` in components. Polling lives in `usePolling` (immediate + interval, keeps last-good data, cleans up on unmount).
- **Graceful degradation.** If polls fail, the UI flips to an "offline" state and a "backend offline" indicator instead of crashing — a core requirement.

## Backend design decisions

- **Layered.** `routes → controllers → services`. Controllers stay thin; logic lives in services (`systemService`, `statusService`, `weatherService`, `assistantService`).
- **Real metrics with safe fallbacks.** `systemService` uses `systeminformation` for cross-platform CPU/memory/disk; every metric is wrapped so a failure yields a sensible fallback rather than a 500.
- **Weather is a service, not route logic.** `weatherService` returns the contract shape with demo data and reads optional `OPENWEATHER_API_KEY` / `WEATHER_LOCATION` from env, leaving a clean seam for a real provider.
- **Safety.** `express.json()`, scoped CORS, request validation (empty chat/command → 400), a 404 handler, and a centralized error handler that logs server-side but never leaks stack traces to clients.
- **Config ordering gotcha (handled).** Services read `process.env` at module load, so `config.ts` (which runs `dotenv`) is imported before them in both `app.ts` and `server.ts`.

## How frontend and backend communicate

- The frontend's typed service layer calls the Express API at `VITE_API_URL` (default `http://localhost:3000`).
- On load and every 5s it polls `/api/system` and `/api/status`; weather every 60s. Successful polls mark the backend "online".
- Chat submits `POST /api/chat {message}` and renders `{reply, timestamp, state}`. Each chat/command increments the server's `commands` counter, surfaced back through `/api/status`.
- All shapes conform to `API-CONTRACT.md`; the orchestrator's integration pass verified live responses, the command counter incrementing, and CORS from `:5173`.

## How the JARVIS state machine works

States: `idle | listening | thinking | speaking | offline | error`.

- The frontend mirrors the backend's `assistantState` from polling, with a **local override during a chat turn**: user message renders immediately → state `thinking` → `POST /api/chat` → reply renders → brief `speaking` → back to `idle`.
- Loss of backend (failed polls) forces `offline`; a request/parse failure surfaces `error` and a graceful error bubble.
- `JarvisCore` varies its animation per state — e.g. slow breathing pulse (idle), shimmer + ripple (listening), faster ring rotation + spoke flicker (thinking), rim equalizer + brightness pulse (speaking), dimmed/desaturated (offline). It honors `prefers-reduced-motion`.

## How system telemetry works

- `GET /api/system` collects CPU load, memory (used/total/percentage in GB), disk (used/total/percentage in GB), and a derived load `{value, label}` (Low/Moderate/High) from `systeminformation`.
- `GET /api/status` reports process uptime (seconds), sessions, the commands counter, and current assistant state.
- The frontend polls both every 5s and renders progress bars, the uptime clock (HH:MM:SS), and the system-load indicator. Values are integers 0–100 per the contract.

## Browser APIs used

- **MediaDevices `getUserMedia`** — local camera preview only; frames never leave the browser.
- **Web Speech `SpeechRecognition`** — voice input (Chromium); disabled-with-tooltip fallback elsewhere.
- **Web Speech `SpeechSynthesis`** — optional spoken replies, off by default.
- **Canvas 2D** — the animated core particle field / spokes / vortex.
- **`prefers-reduced-motion`** — accessibility guard on animations.

## QA results

See `docs/test-report.md` for the full execution. **Final verdict: PASS.** Of 82 planned cases, 74 were executed/verified live (72 pass, plus BUG-1 fixed → effectively all functional cases pass), with 8 manual-gesture cases (permission dialogs, real reduced-motion toggle) code-verified only. Evidence: backend **11/11** Vitest/Supertest passing; clean `tsc + vite build`; a live headless Playwright pass at 1920×1080 and 390×844 with **0 console errors / 0 page errors / no horizontal scroll** (screenshots in `docs/screenshots/`); the fiery-amber core confirmed against `CORE-VISUAL.md`; and the orchestrator's live full-stack checks (real metrics, chat + command-counter increment, CORS). One S3 defect (BUG-1, `uptime` shadowed by `time`) was found by QA and **fixed + re-verified** by the orchestrator; two S4 items (refresh-reload, TXT export) remain as documented known limitations.

## Future LLM integration approach

The assistant is deliberately isolated so an LLM can replace the rule engine without touching the HTTP route:

1. Keep `POST /api/chat` and its contract exactly as-is.
2. In `services/assistantService.ts`, swap the rule-based `generateReply(message)` for an async call to an LLM provider (e.g. an AI-gateway `"provider/model"` string, or a direct SDK), passing a JARVIS system prompt plus live context (current `/api/system` + `/api/status` snapshots) so replies stay grounded in real telemetry.
3. Read the API key from env (never commit it); keep the current rule engine as an offline/fallback path when no key is configured.
4. Optionally stream tokens back (the Node runtime supports SSE/streaming) and drive the `speaking` state from the stream.

Because the route already delegates to the service and the frontend already renders `{reply, timestamp, state}`, this is an additive change with no interface churn.
