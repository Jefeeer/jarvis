# J.A.R.V.I.S API Contract (SHARED — DO NOT DEVIATE)

This is the single source of truth for the frontend/backend interface.
Both Frontend Dev and Backend Dev MUST implement exactly these shapes.
If a change is needed, message the orchestrator BEFORE changing it.

## Configuration
- Backend runs on: `http://localhost:3000`
- Frontend runs on: `http://localhost:5173`
- Frontend reads base URL from `import.meta.env.VITE_API_URL` (default `http://localhost:3000`)
- All API routes are prefixed with `/api`
- CORS: backend allows `http://localhost:5173`
- Content-Type: `application/json`
- Frontend polls `GET /api/system` and `GET /api/status` every 5000ms (polling, not WebSocket).

## Endpoints

### GET /api/health
```json
{ "status": "online", "service": "JARVIS", "timestamp": "2025-07-23T14:52:27.000Z" }
```

### GET /api/system
```json
{
  "cpu": { "usage": 8 },
  "memory": { "used": 7, "total": 16, "percentage": 44 },
  "disk": { "used": 439, "total": 475, "percentage": 92 },
  "load": { "value": 26, "label": "Moderate" }
}
```
- `cpu.usage`, `memory.percentage`, `disk.percentage`, `load.value` are integers 0-100.
- `memory.used`/`memory.total` in GB (numbers). `disk.used`/`disk.total` in GB.
- `load.label` ∈ "Low" | "Moderate" | "High".

### GET /api/status
```json
{ "status": "online", "uptime": 439, "sessions": 1, "commands": 0, "assistantState": "idle" }
```
- `uptime` in seconds (integer, since backend start).
- `assistantState` ∈ "idle" | "listening" | "thinking" | "speaking" | "offline" | "error".

### GET /api/weather
```json
{
  "temperature": 25.2,
  "location": "Quezon City, PH",
  "condition": "Overcast clouds",
  "icon": "clouds",
  "humidity": 94,
  "windSpeed": 5.8,
  "feelsLike": 26.3
}
```
- `icon` ∈ "clear" | "clouds" | "rain" | "drizzle" | "thunderstorm" | "snow" | "mist" (frontend maps to a Lucide icon).

### POST /api/chat
Request:
```json
{ "message": "Hello Jarvis" }
```
Response (200):
```json
{ "reply": "Hello. How can I assist you today?", "timestamp": "2025-07-23T14:52:27.000Z", "state": "idle" }
```
- Empty/blank `message` → 400 `{ "error": "message is required" }`.
- Increments the `commands` counter (reflected in /api/status).

### POST /api/command
Request:
```json
{ "command": "system status" }
```
Response (200):
```json
{ "success": true, "command": "system status", "result": "...", "timestamp": "..." }
```
- Empty/blank `command` → 400 `{ "error": "command is required" }`.

## Error format (all endpoints)
```json
{ "error": "human readable message" }
```
- 400 for validation, 404 for unknown route, 500 for server errors (no stack traces leaked).

## Assistant command engine (backend) — recognize at minimum:
hello, who are you, system status, cpu usage, memory usage, disk usage,
weather, time, date, help, clear, uptime. Unknown → a friendly fallback reply.
