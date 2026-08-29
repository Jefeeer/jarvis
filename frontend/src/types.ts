// Shared API types — mirror API-CONTRACT.md exactly. Do not deviate.

export type AssistantState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'offline'
  | 'error';

export interface Health {
  status: string;
  service: string;
  timestamp: string;
}

export interface SystemInfo {
  cpu: { usage: number };
  memory: { used: number; total: number; percentage: number };
  disk: { used: number; total: number; percentage: number };
  load: { value: number; label: 'Low' | 'Moderate' | 'High' };
}

export interface StatusInfo {
  status: string;
  uptime: number;
  sessions: number;
  commands: number;
  assistantState: AssistantState;
}

export type WeatherIcon =
  | 'clear'
  | 'clouds'
  | 'rain'
  | 'drizzle'
  | 'thunderstorm'
  | 'snow'
  | 'mist';

export interface Weather {
  temperature: number;
  location: string;
  condition: string;
  icon: WeatherIcon;
  humidity: number;
  windSpeed: number;
  feelsLike: number;
}

export interface ChatResponse {
  reply: string;
  timestamp: string;
  state: AssistantState;
}

export interface CommandResponse {
  success: boolean;
  command: string;
  result: string;
  timestamp: string;
}

export type Role = 'user' | 'jarvis';

export interface Message {
  id: string;
  role: Role;
  text: string;
  timestamp: string; // ISO
  error?: boolean;
}
