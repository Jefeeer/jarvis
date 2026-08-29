// Single typed API layer. NO raw fetch() elsewhere in the app.
// Centralizes base URL, timeouts, JSON parsing, and error normalization.

import type {
  ChatResponse,
  CommandResponse,
  Health,
  StatusInfo,
  SystemInfo,
  Weather,
} from '../types';

const BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

const TIMEOUT_MS = 8000;

/** Thrown for any failed request. `offline` = network/timeout (backend unreachable). */
export class ApiError extends Error {
  status: number;
  offline: boolean;
  constructor(message: string, status = 0, offline = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.offline = offline;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: opts.method ?? 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: controller.signal,
    });
  } catch (err) {
    // Network failure, CORS block, or timeout abort -> backend treated as offline.
    const aborted = err instanceof DOMException && err.name === 'AbortError';
    throw new ApiError(
      aborted ? 'Request timed out' : 'JARVIS backend offline',
      0,
      true,
    );
  } finally {
    clearTimeout(timer);
  }

  // Parse JSON if present; tolerate empty bodies.
  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && 'error' in data
        ? String((data as { error: unknown }).error)
        : null) ?? `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, false);
  }

  return data as T;
}

export const getHealth = () => request<Health>('/api/health');
export const getSystem = () => request<SystemInfo>('/api/system');
export const getStatus = () => request<StatusInfo>('/api/status');
export const getWeather = () => request<Weather>('/api/weather');

export const sendChat = (message: string) =>
  request<ChatResponse>('/api/chat', { method: 'POST', body: { message } });

export const sendCommand = (command: string) =>
  request<CommandResponse>('/api/command', {
    method: 'POST',
    body: { command },
  });
