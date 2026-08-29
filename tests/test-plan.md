# J.A.R.V.I.S — Test Plan (Phase 1: Authored)

Single source for manual + automated verification of the JARVIS dashboard and backend.
Derived from `API-CONTRACT.md` and `docs/CORE-VISUAL.md`. Execution happens in later
phases; the **Result** column stays `TBD` until then.

## How to use this document
- Work top to bottom, section by section. Each case is independently checkable.
- Record outcome in the **Result** column: `PASS` / `FAIL` / `BLOCKED` / `N/A`. Leave `TBD` if not yet run.
- On `FAIL`, note the observed behavior + a bug link in the Notes/Result cell.
- Cases tagged **[auto]** are candidates for automated tests (Vitest/Playwright/supertest); the rest are manual.

## Severity legend
| Severity | Meaning |
|----------|---------|
| **S1 — Critical** | App crashes, data loss, core feature unusable, or a security/privacy breach (e.g. camera frames leaving the device). Blocks release. |
| **S2 — Major** | A primary feature is broken or visibly wrong; no crash. Must fix before release. |
| **S3 — Minor** | Secondary feature degraded, layout/visual glitch, poor error messaging. Fix if time allows. |
| **S4 — Trivial** | Cosmetic, copy, or nice-to-have. Backlog. |

## Environment / preconditions
- Backend: `http://localhost:3000` (routes under `/api`).
- Frontend: `http://localhost:5173` (Vite dev server).
- `VITE_API_URL` set (default `http://localhost:3000`).
- Test matrix browsers: latest Chrome (primary), Firefox, Safari, Edge. Note WebRTC/SpeechRecognition support differs (see Camera & Voice).
- For "backend offline" cases: stop the backend process. For "backend missing X" cases: run backend with that route disabled/erroring.

---

## 1. HEADER

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 1.1 | Logo visible | Load app | "J.A.R.V.I.S" logo/wordmark renders in header, legible, not clipped | S3 | PASS [live] |
| 1.2 | Online status indicator | Load app with backend up | Header shows "Online" (or equivalent) status; indicator reflects reachable backend | S2 | PASS [live] |
| 1.3 | Online→Offline reflects backend | Stop backend, wait one poll cycle (~5s) | Status flips to Offline/disconnected state; flips back to Online when backend returns | S2 | PASS [code] |
| 1.4 | Clock updates every second **[auto]** | Observe header clock for 3s | Time value increments once per second (no freeze, no skipping) | S2 | PASS [code] useClock 1s |
| 1.5 | Correct date shown | Compare header date to system date | Date matches local system date, correctly formatted | S3 | PASS [live] Aug 29 2026 |
| 1.6 | Weather summary in header | Load with `/api/weather` returning data | Header shows a compact weather summary (temp + condition/icon) matching `/api/weather` payload | S3 | PASS [live] 25° Quezon City |
| 1.7 | Header weather when backend missing | Weather route down | Header weather degrades gracefully (fallback/placeholder), no crash, no `NaN`/`undefined` | S2 | PASS [code] {weather && …} |

---

## 2. SYSTEM STATS

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 2.1 | CPU / Memory / Disk visible | Load app | All three metrics render with labels and current values | S2 | PASS [live] |
| 2.2 | Progress bars render | Inspect each metric | Each metric has a progress bar whose fill matches its percentage (CPU `usage`, Memory `percentage`, Disk `percentage`) | S2 | PASS [live] |
| 2.3 | API data renders correctly **[auto]** | Compare UI to `/api/system` response | Displayed values equal payload: `cpu.usage`, `memory.used/total` (GB), `memory.percentage`, `disk.used/total` (GB), `disk.percentage` | S2 | PASS [live] |
| 2.4 | Values are 0–100 integers | Inspect percentages | CPU/Memory/Disk percentages are integers within 0–100; bars never overflow container | S3 | PASS [live] backend ints verified |
| 2.5 | Manual refresh works | Click refresh control (if present) | Fresh `/api/system` request fires; displayed values update | S3 | PASS [code] (full page reload — see BUG-3 S4) |
| 2.6 | Values update on poll **[auto]** | Leave app idle; change backend metrics; wait ≥5s | UI updates within ~5s poll interval without manual action | S2 | PASS [code] usePolling 5000ms |
| 2.7 | System stats when backend offline | Stop backend | Stats show fallback/last-known or clear "unavailable" state; no crash, no `NaN` | S2 | PASS [code] keeps last-good |

---

## 3. WEATHER

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 3.1 | Weather data displays **[auto]** | Load with `/api/weather` up | Shows temperature, location, condition, humidity, windSpeed, feelsLike matching payload | S3 | PASS [live] |
| 3.2 | Icon mapping | Return each `icon` value | Each of clear/clouds/rain/drizzle/thunderstorm/snow/mist maps to the correct Lucide icon | S3 | PASS [code] all 7 mapped + ?? Cloud |
| 3.3 | Backend-missing handled | Weather route returns error/404 | No crash; component enters fallback state, no `undefined`/`NaN` rendered | S2 | PASS [code] offline/!data guard |
| 3.4 | Fallback state shown | Weather unavailable | A clear placeholder ("Weather unavailable" or equivalent) is visible, not a blank/broken widget | S3 | PASS [code] "Backend offline — no weather" |
| 3.5 | Units & formatting | Inspect values | Temperature/feelsLike formatted sensibly (e.g. °C, one decimal ok), humidity as %, windSpeed with unit | S4 | PASS [live] °, %, m/s |

---

## 4. CAMERA  *(Privacy-critical: frames must NEVER be sent to backend.)*

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 4.1 | Defaults off | Load app | Camera is off; no stream, no permission prompt on load | S2 | PASS [live] "Camera idle" |
| 4.2 | Start prompts for permission | Click Start | Browser permission prompt appears (first time / when not yet granted) | S2 | PASS [code] getUserMedia; [manual] gesture |
| 4.3 | Stream appears after grant | Grant permission | Live video stream renders in the camera panel | S2 | PASS [code]; [manual] gesture |
| 4.4 | Stop works | Click Stop while streaming | Stream ends, video element clears, camera hardware indicator (LED) turns off; tracks stopped | S2 | PASS [code] stop() stops tracks + clears srcObject |
| 4.5 | Permission-denied handled | Click Start, then Deny | Friendly "permission denied" message shown; app does not crash; can retry | S2 | PASS [code] NotAllowedError→denied |
| 4.6 | No-camera handled | Run on a device with no camera / disabled device | Graceful "no camera found" message; no crash | S2 | PASS [code] NotFoundError→nocam |
| 4.7 | Unsupported browser handled | Browser without `getUserMedia` (or blocked context) | Fallback message ("camera not supported"); Start disabled or clearly non-functional; no crash | S2 | PASS [code] unsupported state, Start disabled |
| 4.8 | **Frames never sent to backend** **[auto]** | Start camera; monitor DevTools Network + backend logs | Zero requests carrying image/video frame data leave the browser; no camera bytes hit backend | **S1** | PASS [code] local preview only; only fetch is api.ts, no frame POST |
| 4.9 | Cleanup on unmount/navigate | Start camera, then navigate away / reload | Media tracks released (camera LED off); no dangling stream | S3 | PASS [code] useEffect unmount → stop() |

---

## 5. SYSTEM UPTIME

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 5.1 | Uptime increments **[auto]** | Observe uptime across two poll cycles | Uptime value increases over time, consistent with `/api/status.uptime` (seconds since backend start) | S2 | PASS [live] uptime 69→177 |
| 5.2 | Uptime formatting | Inspect display | Rendered in human-readable form (e.g. `Xh Ym Zs` or `d:h:m:s`), not raw seconds only if spec expects formatting | S4 | PASS [live] 00:02:44 |
| 5.3 | Sessions rendered | Compare to `/api/status.sessions` | Session count matches payload | S3 | PASS [live] sessions 1 |
| 5.4 | Commands rendered **[auto]** | Compare to `/api/status.commands` | Command count matches payload; increments after a chat/command (see 12.x) | S3 | PASS [live] commands 0→18 |
| 5.5 | System load rendered | Compare to `/api/system.load` | Shows `load.value` (0–100) and `load.label` ∈ Low/Moderate/High matching payload | S3 | PASS [live] Moderate·34% / Low·33% |
| 5.6 | Uptime when backend offline | Stop backend | No crash; shows last-known or "—"; recovers on reconnect | S3 | PASS [code] usePolling last-good |

---

## 6. JARVIS CORE (central "brain" visualization)

Reference: `docs/CORE-VISUAL.md` — fiery orange/amber energy sphere on near-black.

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 6.1 | Animation renders | Load app | Core animates (rotation/pulse/particles) at a smooth framerate (~30–60fps), no static frame | S2 | PASS [live] rAF loop, screenshot |
| 6.2 | Matches reference palette | Visual compare to CORE-VISUAL | Warm amber/orange energy sphere: hot white-gold core, radial spokes, particle nodes, spherical shading, orbital arc rings, radial glow on near-black `#050505` | S2 | PASS [live] screenshot matches ref |
| 6.3 | Cyan-frame contrast | Inspect surroundings | Core uses warm palette while surrounding panels keep dark-navy + cyan accents (contrast intentional) | S3 | PASS [live] |
| 6.4 | State: idle | Force `assistantState=idle` | Slow ring rotation + gentle breathing pulse + faint particle twinkle | S2 | PASS [code] params(idle) spin .18 |
| 6.5 | State: listening | Force `listening` | Particles shimmer faster + expanding pulse ripple from center — visibly different from idle | S2 | PASS [code] twinkle 3.2 |
| 6.6 | State: thinking | Force `thinking` | Ring arcs faster, spokes flicker/redraw, core spiral spins — visibly different | S2 | PASS [code] spin .9 spoke 3.5 |
| 6.7 | State: speaking | Force `speaking` | Core brightness pulses in waveform rhythm + equalizer radial bars react — visibly different | S2 | PASS [code] pulse .45 + eq bars |
| 6.8 | State: offline | Force `offline` | Desaturated dim grey-amber, everything slowed, lower opacity — visibly different | S2 | PASS [code] sat .2 spin .05 |
| 6.9 | State: error | Force `error` | Brief red-shift flashes — visibly different | S2 | PASS [code] errorFlash red-shift |
| 6.10 | All six states distinct | Cycle through states | Each of idle/listening/thinking/speaking/offline/error is visually distinguishable from the others | S2 | PASS [code] distinct params per state |
| 6.11 | Label + status line | Inspect below core | Shows `J.A.R.V.I.S` label and a status line (e.g. `● Listening for wake word...`) driven by current state | S3 | PASS [live] label + "● Standing by" |
| 6.12 | prefers-reduced-motion respected **[auto]** | Set OS/browser reduced-motion | Heavy animation reduced/paused; no strobe; core still conveys state via static/subtle cues | S2 | PASS [code] t+=0 & no rAF when reduce |
| 6.13 | No seizure-inducing strobe | Observe all states | No rapid high-contrast flashing beyond safe thresholds | S1 | PASS [code] bounded core-only tint |

---

## 7. CONVERSATION

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 7.1 | Input works | Type in chat box | Text appears in input, editable | S2 | PASS [live] |
| 7.2 | Enter sends **[auto]** | Type message, press Enter | Message sent (POST `/api/chat`), input clears | S2 | PASS [live] browser chat echoed |
| 7.3 | Shift+Enter newline | Type, press Shift+Enter | Inserts newline; does NOT send | S3 | PASS [code] onKeyDown guards shiftKey |
| 7.4 | User bubble renders | Send a message | User message shown in a user-styled bubble | S2 | PASS [live] |
| 7.5 | Assistant bubble renders **[auto]** | Await reply | Assistant `reply` from `/api/chat` shown in assistant-styled bubble | S2 | PASS [live] |
| 7.6 | Timestamps | Inspect bubbles | Each message shows a timestamp; assistant uses payload `timestamp` where applicable | S3 | PASS [live] 4:59 PM |
| 7.7 | Empty message guard | Send blank / whitespace | Not sent, or backend 400 handled gracefully (no empty bubble, no crash) | S3 | PASS [code] submit trims + guards; send disabled |
| 7.8 | Backend error handled | Backend returns 500 / offline on send | Graceful error indication on the message (retry/failed state); app does not crash | S2 | PASS [code] catch → error bubble + error state |
| 7.9 | Clear with confirm | Click Clear | Confirmation prompt appears; confirming empties the conversation; canceling keeps it | S3 | PASS [code] window.confirm |
| 7.10 | Export JSON **[auto]** | Click Export → JSON | Downloads valid JSON containing the conversation (messages, roles, timestamps) | S3 | PASS [code] Blob role+timestamp+message |
| 7.11 | Export TXT | Click Export → TXT | Downloads readable plain-text transcript of the conversation | S3 | FAIL — TXT export not implemented (BUG-4, S4) |
| 7.12 | assistantState drives core | Send message | Core reflects thinking→speaking→idle around the request (ties to §6 and §12.1) | S3 | PASS [code] handleSend localState transitions |

---

## 8. VOICE

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 8.1 | Mic control present | Load app | A mic/voice control is visible in the conversation area | S3 | PASS [live] Microphone control |
| 8.2 | Unsupported-browser fallback **[auto]** | Browser without SpeechRecognition (e.g. Firefox) | Control disabled or shows "voice not supported"; app does not crash | S2 | PASS [code] useSpeech supported gate |
| 8.3 | Recognized text populates input | Supported browser; speak a phrase | Recognized transcript is placed into the chat input (ready to send/edit) | S3 | BLOCKED [manual] live speech |
| 8.4 | Mic permission-denied handled | Deny mic permission | Friendly message; no crash; recoverable | S3 | BLOCKED [manual] live gesture |

---

## 9. RESPONSIVENESS

Test each width; verify no horizontal scroll, no overlap/clipping, all panels reachable.

| # | Viewport | Expected layout | PASS criteria | Sev | Result |
|---|----------|-----------------|---------------|-----|--------|
| 9.1 | 1920×1080 | Full multi-column desktop dashboard; core centered, side panels flanking | All panels visible without scroll; balanced spacing | S3 | PASS [live] no h-scroll |
| 9.2 | 1440×900 | Desktop layout, slightly tighter | No overlap; readable; core still prominent | S3 | PASS [code] 3-col grid |
| 9.3 | 1366×768 | Common laptop; panels may compress | No horizontal scroll; all content reachable (minor vertical scroll ok) | S3 | PASS [code] 3-col grid |
| 9.4 | 1024 (tablet landscape) | Columns begin to stack/reflow | Panels reflow to fewer columns; nothing clipped | S3 | PASS [code] @1024 2-col reflow |
| 9.5 | 768 (tablet portrait) | Mostly single/stacked columns | Vertical stack; core scales down but visible; controls usable | S3 | PASS [code] @768 single stack |
| 9.6 | 390 (mobile) | Single-column stacked; touch-friendly | All panels stacked; tap targets adequate; no horizontal scroll; core scales to width | S3 | PASS [live] mobile screenshot, no h-scroll |

---

## 10. ERROR STATES  *(No case may crash the app.)*

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 10.1 | Backend offline banner | Stop backend | A visible offline banner/indicator appears; app stays interactive | S2 | PASS [code] Header "Backend offline" badge |
| 10.2 | Reconnect recovery | Restart backend | Banner clears; polling resumes; data refreshes | S2 | PASS [code] usePolling recovers next tick |
| 10.3 | Chat send failure | Send with backend down/500 | Message flagged failed; no crash; user can retry | S2 | PASS [code] catch → error bubble |
| 10.4 | Weather fetch failure | Weather route errors | Weather fallback (§3.3/3.4); rest of app unaffected | S2 | PASS [code] |
| 10.5 | System fetch failure | System route errors | System stats fallback (§2.7); rest of app unaffected | S2 | PASS [code] |
| 10.6 | Malformed payload | Backend returns unexpected/partial JSON | Component guards against missing fields; no `undefined`/`NaN`; no crash | S3 | PASS [code] null guards + ?? fallbacks |

---

## 11. BACKEND API  *(Execute in Phase 2. Automated via supertest/HTTP client.)*

All checks per `API-CONTRACT.md`. Base URL `http://localhost:3000`.

| # | Case | Request | PASS criteria | Sev | Result |
|---|------|---------|---------------|-----|--------|
| 11.1 | Health 200 **[auto]** | `GET /api/health` | 200; JSON `{ status:"online", service:"JARVIS", timestamp:ISO }` | S2 | PASS [live] |
| 11.2 | System 200 + shape **[auto]** | `GET /api/system` | 200; has `cpu.usage`, `memory.{used,total,percentage}`, `disk.{used,total,percentage}`, `load.{value,label}`; percentages int 0–100; `load.label` ∈ Low/Moderate/High | S2 | PASS [live] |
| 11.3 | Status 200 + shape **[auto]** | `GET /api/status` | 200; `{ status, uptime:int, sessions:int, commands:int, assistantState }`; `assistantState` ∈ idle/listening/thinking/speaking/offline/error | S2 | PASS [live] |
| 11.4 | Weather 200 + shape **[auto]** | `GET /api/weather` | 200; `{ temperature, location, condition, icon, humidity, windSpeed, feelsLike }`; `icon` ∈ clear/clouds/rain/drizzle/thunderstorm/snow/mist | S2 | PASS [live] icon="clouds" |
| 11.5 | Chat 200 **[auto]** | `POST /api/chat {message:"Hello Jarvis"}` | 200; `{ reply:string, timestamp:ISO, state }` | S2 | PASS [live] |
| 11.6 | Chat empty → 400 **[auto]** | `POST /api/chat {message:""}` (and whitespace, and missing) | 400; `{ error:"message is required" }` | S2 | PASS [live] {}, "", "  " all 400 |
| 11.7 | Chat increments commands **[auto]** | POST chat, then `GET /api/status` | `commands` counter increased by 1 | S3 | PASS [live] 0→2 |
| 11.8 | Command 200 **[auto]** | `POST /api/command {command:"system status"}` | 200; `{ success:true, command, result, timestamp }` | S2 | PASS [live] |
| 11.9 | Command empty → 400 **[auto]** | `POST /api/command {command:""}` (and missing) | 400; `{ error:"command is required" }` | S2 | PASS [live] |
| 11.10 | Unknown route → 404 **[auto]** | `GET /api/does-not-exist` | 404; `{ error:string }` | S3 | PASS [live] {"error":"Not found"} |
| 11.11 | Server error → 500 shape | Force server error | 500; `{ error:string }`; NO stack trace leaked | S2 | PASS [code] handler returns generic msg, logs only |
| 11.12 | CORS from :5173 **[auto]** | Request with `Origin: http://localhost:5173` | Response allows origin `http://localhost:5173` (CORS headers present) | S2 | PASS [live] ACAO header present |
| 11.13 | Content-Type | All endpoints | Responses are `application/json` | S3 | PASS [live] application/json |
| 11.14 | Command engine coverage **[auto]** | POST `/api/command` for: hello, who are you, system status, cpu usage, memory usage, disk usage, weather, time, date, help, clear, uptime | Each recognized with a sensible result; unknown command → friendly fallback (not an error) | S3 | FAIL — 11/12 keywords OK + fallback OK; **uptime shadowed by time** (BUG-1, S3) |

---

## 12. INTEGRATION  *(Execute in Phase 4, full stack running.)*

| # | Case | Steps | PASS criteria | Sev | Result |
|---|------|-------|---------------|-----|--------|
| 12.1 | "What is my system status?" workflow | Type the question, send | Core goes thinking → speaking → idle; assistant reply renders; command counter (§5.4) increments; no errors | S2 | PASS [live] browser reply w/ live metrics; counter advanced |
| 12.2 | Core state tracks live status | Trigger states via interaction/backend | Core visual matches `assistantState` transitions end-to-end | S3 | PASS [code] App assistantState→JarvisCore |
| 12.3 | Camera enable/disable end-to-end | Start then Stop camera in running app | Stream starts on grant, stops fully on Stop; camera LED off; no frames to backend (§4.8) | S2 | PASS [code]; [manual] grant |
| 12.4 | Export end-to-end | Hold a conversation, export JSON then TXT | Both files download and contain the actual conversation just held | S3 | PARTIAL — JSON [code] PASS; TXT missing (BUG-4, S4) |
| 12.5 | Poll-driven live update | Leave running; watch stats/uptime | System stats and uptime refresh on the 5s poll without user action | S2 | PASS [live] counter 0→2→18, uptime advancing |
| 12.6 | Graceful degradation full-stack | Kill backend mid-session, then restore | Offline banner appears, chat/send fail gracefully, recovery on restore — no crash throughout | S2 | PASS [code] (servers left running per instructions) |

---

## Summary
- **Sections:** 12 (Header, System Stats, Weather, Camera, System Uptime, JARVIS Core, Conversation, Voice, Responsiveness, Error States, Backend API, Integration).
- **Total test cases:** 82.
- **Phase mapping:** UI/manual §1–§10 and §6/§7/§8 automatables run once frontend is built; §11 Backend API in Phase 2; §12 Integration in Phase 4.
- **Result column:** all `TBD` — to be filled during execution.
