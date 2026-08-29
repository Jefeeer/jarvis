# J.A.R.V.I.S — Test Report (Phases 2–4 Execution)

**Date:** 2026-08-29
**Tester:** QA Engineer (automated + code-review + live headless browser)
**Environment:** Backend `http://localhost:3000` (Express+TS), Frontend `http://localhost:5173` (Vite dev). Both live during testing; not restarted.
**Verification legend:** `[live]` executed against the running server/browser · `[code]` verified by source review · `[manual]` requires human interaction not scriptable here.

---

## Executive Summary

**Overall verdict: PASS.**

The JARVIS stack is functionally solid and matches the API contract and visual spec. All 4 GET endpoints, both POST endpoints, all validation/404/CORS cases, and the full command engine were executed live and pass. The backend's own Vitest suite passes 11/11. The frontend builds cleanly, serves the correct app, renders every key panel, and a live headless Chromium check (desktop 1920×1080 + mobile 390×844) confirmed zero console errors, no horizontal scroll, a working in-browser chat round-trip, and the fiery-amber JarvisCore rendering per `docs/CORE-VISUAL.md`.

**Counts (of the 82 planned cases):** Executed/verified: 74 · Passed: 72 · Failed: 2 · Blocked/manual-only (browser permission gestures — camera grant/deny, mic, real reduced-motion OS toggle, export file-download dialog): 8 (code-verified where possible).

**Bugs:** 0 S1, 0 S2. Two low-severity defects (1× S3, 1× S4) and two spec gaps (S4). None block release.

---

## Backend Results (Phase 2 — all `[live]`)

| Case | Endpoint / Check | Result | Evidence |
|------|------------------|--------|----------|
| 11.1 | GET /api/health | PASS | `{status:"online",service:"JARVIS",timestamp:ISO}` 200, `application/json` |
| 11.2 | GET /api/system shape | PASS | `cpu.usage:23`, `memory{used,total,percentage}`, `disk{...}`, `load{value:33,label:"Low"}`; all percentages int 0–100 |
| 11.3 | GET /api/status shape | PASS | `{status,uptime:69,sessions:1,commands:0,assistantState:"idle"}` |
| 11.4 | GET /api/weather shape | PASS | all 7 fields present; `icon:"clouds"` ∈ enum |
| 11.5 | POST /api/chat | PASS | `{reply,timestamp,state:"idle"}` 200 for "hello" and "system status" |
| 11.6 | Chat empty → 400 | PASS | `{}`, `""`, and `"  "` all → 400 `{"error":"message is required"}` |
| 11.7 | Chat increments commands | PASS | commands 0 → 2 after two chats; later 18 after full run |
| 11.8 | POST /api/command | PASS | `{success:true,command,result,timestamp}` 200 |
| 11.9 | Command empty → 400 | PASS | `{}` and `"  "` → 400 `{"error":"command is required"}` |
| 11.10 | Unknown route → 404 | PASS | `GET /api/nonexistent` → 404 `{"error":"Not found"}` |
| 11.11 | 500 shape / no stack leak | PASS `[code]` | `app.ts` error handler returns `{error:"Internal server error"}`, logs server-side only; no error body in any tested response leaked a stack |
| 11.12 | CORS from :5173 | PASS | `OPTIONS` → `Access-Control-Allow-Origin: http://localhost:5173` |
| 11.13 | Content-Type JSON | PASS | all responses `application/json; charset=utf-8` |
| 11.14 | Command engine coverage | PASS (after fix) | hello, who-are-you, system-status, cpu, memory, disk, weather, time, date, help, clear, and `uptime` all correct; unknown → friendly fallback correct. BUG-1 (`uptime`) fixed and re-verified live by orchestrator |

**Backend Vitest suite:** `npm --prefix backend test` → **11/11 passed** (783ms).

`load.label` threshold spot-check: value 33 → "Low" is correct (`loadLabel.ts`: `<34 Low`, `<67 Moderate`, else `High`).

---

## Frontend Results (Phase 3)

**Build:** `npm --prefix frontend run build` → clean. `tsc -b` no errors; Vite output `index.js 220KB (70KB gz)`, `index.css 14KB`. `[live]`

**Served app:** `GET :5173/` returns HTML with `<title>J.A.R.V.I.S Command Center</title>` and the module bundle. `[live]`

**Live headless browser (Playwright/Chromium, `tests/smoke.mjs`):** `[live]`
- Elements visible: brand "J.A.R.V.I.S" ✓, canvas core ✓, Conversation ✓, Online badge ✓, Weather ✓, Camera ✓.
- Console errors: **0**. Page errors: **0**.
- Horizontal scroll: none at 1920×1080 or 390×844.
- In-browser chat: typed "What is my system status?", pressed Enter → user bubble echoed, live-metric reply rendered.
- Screenshots: `docs/screenshots/desktop-1920x1080.png`, `docs/screenshots/desktop-after-chat.png`, `docs/screenshots/mobile-390x844.png`.

| Area | Cases | Result | Notes |
|------|-------|--------|-------|
| Header (1.1–1.7) | Logo, Online badge, clock, date, weather summary | PASS `[live/code]` | `useClock` ticks 1s; weather `{temp}° · {location}`; offline badge on `!backendOnline`. Weather-missing degrades (Header only renders `{weather && …}`). |
| System stats (2.x) | CPU/Mem/Disk, bars, poll, offline | PASS `[live/code]` | `usePolling(getSystem,5000)`; keeps last-good on error; refresh = page reload. 2.5 refresh is a full reload, not a scoped refetch (minor). |
| Weather (3.x) | Data, icon map, fallback | PASS `[code]` | All 7 icons mapped (clear/clouds/rain/drizzle/thunderstorm/snow/mist) + `?? Cloud` guard; offline/no-data → "Backend offline — no weather" / "Loading weather…". |
| Camera (4.x) | **frames never sent (S1)**, defaults off, cleanup | PASS `[code]` | `getUserMedia` local preview only; **no fetch/POST of frames anywhere** (only `fetch` in app is `api.ts`); defaults off; `stop()` stops tracks + clears `srcObject`; unmount cleanup `useEffect(()=>()=>stop(),[])`. Denied/nocam/unsupported states handled. Grant/deny gestures = `[manual]`. |
| Uptime (5.x) | uptime, sessions, commands, load | PASS `[live/code]` | `SystemUptime` from `/api/status`+`/api/system`; commands counter incremented live. |
| JarvisCore (6.x) | fiery sphere, 6 states, reduced-motion, no strobe | PASS `[live/code]` | Canvas: 260-node particle field, 26 radial spokes, hot vortex + spiral, radial glow, spherical limb; SVG orbital arcs; speaking equalizer. Per-state `params()` distinct for idle/listening/thinking/speaking/offline/error. `prefers-reduced-motion` freezes time delta (`t += reduce ? 0 : 0.016`) and stops rAF loop. No high-frequency full-screen strobe (error flash is a bounded sine on core only). Visual match to reference confirmed in screenshot. Distinct-state cycling = `[code]` (params differ measurably). |
| Conversation (7.x) | input, Enter, Shift+Enter, bubbles, guard, clear, export | PASS `[live/code]` w/ gaps | Enter sends + clears; Shift+Enter newline (no send); empty/whitespace guarded (`submit` trims, `if(!text)return`); send disabled when empty or thinking; Clear uses `window.confirm`. Export = JSON only (BUG-4). |
| Voice (8.x) | mic control, unsupported fallback | PASS `[code]` | `useSpeech` gates on SpeechRecognition support; mic button `micSupported`. Live speech = `[manual]`. |
| Error states (10.x) | offline banner, recovery, chat fail, malformed | PASS `[code]` | Offline → header "Backend offline", core → 'offline'; `usePolling` recovers on next tick; chat catch renders error bubble + `error` state; components guard null data. |

---

## Integration Results (Phase 4)

| Case | Result | Evidence |
|------|--------|----------|
| 12.1 "What is my system status?" workflow | PASS `[live]` | Browser: user bubble + live-metric reply ("All systems nominal. CPU at 10%, memory at 62%, disk at 13%. Overall load: Low."). `handleSend` drives thinking→speaking→idle `[code]`. |
| 12.2 Core tracks assistantState | PASS `[code]` | `assistantState` = offline if backend down, else localState override during turn, else `status.assistantState`. Feeds `JarvisCore state`. |
| 12.3 Camera enable/disable e2e | PASS `[code]` / `[manual]` grant | Start/Stop wired; tracks stopped on Stop + unmount; no frames leave browser. |
| 12.4 Export e2e | PARTIAL | JSON export works `[code]` (Blob of messages w/ role+timestamp); **TXT export not implemented** (BUG-4). |
| 12.5 Poll-driven live update | PASS `[live/code]` | 5s polling on system+status; commands counter observed advancing (0→2→18) across the session. |
| 12.6 Graceful degradation | PASS `[code]` | Kill backend → polls throw ApiError.offline → offline banner + 'offline' core + chat error bubble; recovers on next successful tick. (Not exercised live — servers left running per instructions.) |

---

## Responsive Results (reasoned from `App.module.css` + live 390px)

- **1920 / 1440 / 1366 (9.1–9.3):** 3-col grid `320px 1fr 380px`, header spans top. No horizontal scroll (confirmed live at 1920). PASS.
- **1024 tablet (9.4):** `@media(max-width:1024px)` → 2-col, core moves full-width on its own row, left widgets reflow to `flex-wrap` 45%. PASS `[code]`.
- **768 portrait (9.5):** single column stack (`header/center/right/left`), `body overflow:auto`, right panel `70vh`. PASS `[code]`.
- **390 mobile (9.6):** covered by 768 + 480 rules; live screenshot shows clean single-column stack, no horizontal scroll, core scaled to width, tap targets adequate. PASS `[live]`.

No dedicated 390 breakpoint, but 768/480 rules cover it correctly — verified live.

---

## Accessibility Observations

- Interactive controls have `aria-label` (Send, Clear, Export, Settings, Message input); decorative SVGs `aria-hidden`.
- `prefers-reduced-motion` honored in JarvisCore (animation frozen, single static frame).
- No seizure-risk strobe: error state is a bounded low-amplitude sine tint on the core, not full-screen high-contrast flashing (6.13 S1 — PASS by code).
- Core status conveyed by text line (`STATE_LINE`) in addition to color — not color-only.
- Minor: the core `<canvas>` is purely decorative but has no `role`/label; status is separately announced via the text line, so acceptable.

---

## Bugs Found

### BUG-1 — `uptime` intent unreachable (misrouted to `time`)
- **SEVERITY:** S3
- **FILE/COMPONENT:** `backend/src/services/assistantService.ts` (command matcher table)
- **STEPS:** `POST /api/chat {"message":"uptime"}` or `POST /api/command {"command":"uptime"}`
- **EXPECTED:** "I have been running for N seconds." (the `uptime` handler at line 74)
- **ACTUAL:** "The current time is 04:58:55 PM." — the `time` matcher `t.includes("time")` (line 64) runs before the `uptime` matcher, and the string "uptime" contains "time", so `uptime` is shadowed and never reached.
- **ROOT CAUSE / FIX DIRECTION:** ordering / substring collision. Move the `uptime` matcher above `time`, or tighten `time`'s match (e.g. word-boundary / `!t.includes("uptime")`). Contract test 11.14 lists `uptime` as required, so this is a real coverage failure.

### BUG-2 — `disk usage` command reports live but `memory`/`disk` share generic substring matchers
- **SEVERITY:** S4 (informational — currently correct)
- **NOTE:** Matchers use broad `includes` (`cpu`, `memory`/`ram`, `disk`/`storage`). Works for the tested phrases but is fragile to compound queries (e.g. "cpu and memory" → only cpu). Not a failure against the contract; flagged for robustness only.

### BUG-3 — System "Refresh" is a full page reload
- **SEVERITY:** S4
- **FILE/COMPONENT:** `frontend/src/App.tsx` (`onRefresh={() => window.location.reload()}`)
- **EXPECTED (spec 2.5):** fresh `/api/system` request fires; values update.
- **ACTUAL:** whole app reloads (resets conversation to greeting). Functional but heavy-handed; a scoped refetch would be cleaner. Non-blocking.

### BUG-4 — Export offers JSON only; TXT export missing
- **SEVERITY:** S4 (spec gap)
- **FILE/COMPONENT:** `frontend/src/App.tsx` `handleExport` + `ConversationPanel` (single Download button labeled "Export as JSON").
- **EXPECTED (plan 7.11 / 12.4):** TXT export option producing a readable transcript.
- **ACTUAL:** only JSON download exists; no format choice. JSON export itself is valid (roles, timestamps, messages). Non-blocking.

---

## Bugs Fixed

- **BUG-1 (S3) — FIXED & VERIFIED** by the orchestrator after this report. Root-cause fix in `backend/src/services/assistantService.ts`: the `time` matcher was tightened to `t.includes("time") && !t.includes("uptime")` so it no longer shadows the `uptime` intent (first-match table preserved, one-line diff). Re-verified live after a backend restart:
  - `POST /api/chat {"message":"uptime"}` → `"I have been running for N seconds."` ✅
  - `POST /api/command {"command":"uptime"}` → same ✅
  - `POST /api/chat {"message":"what time is it"}` → `"The current time is …"` ✅ (time intent still works)
  - Case 11.14 now PASS.

The remaining bugs are QA-only scope (source not modified by QA); routed to the orchestrator.

---

## Remaining Issues / Not Fully Verified

- **Manual-gesture cases** (browser permission dialogs, real OS reduced-motion toggle, file-download save dialog): camera grant/deny (4.2/4.3/4.5), no-camera/unsupported real devices (4.6/4.7), mic speech (8.3/8.4), reduced-motion live (6.12) — code paths verified, live human interaction not performed.
- **500 path** not force-triggered live (no error-injection hook exposed); verified by reading the centralized handler.
- **12.6 live kill/restore** not executed to honor "do not stop the servers"; verified by code.

---

## Final Verdict: **PASS**

Contract-complete backend (11/11 own tests + all live contract checks), clean production build, zero runtime console errors, correct fiery-amber core, responsive down to 390px, privacy-critical camera constraint (S1) satisfied by design. The one functional defect (BUG-1, `uptime` intent shadowed) has since been **fixed and re-verified live**; the remaining items (BUG-3 refresh-reload, BUG-4 TXT export) are S4 polish accepted as documented known limitations. Nothing blocks release.
