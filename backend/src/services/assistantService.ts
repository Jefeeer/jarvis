import { getSystemSnapshot } from "./systemService.js";
import { getWeather } from "./weatherService.js";
import { getStatus } from "./statusService.js";

export interface AssistantReply {
  reply: string;
  state: "idle" | "listening" | "thinking" | "speaking" | "offline" | "error";
}

type Handler = () => Promise<string> | string;

/**
 * Command engine: matches free-text input against known intents and
 * produces a JARVIS-style reply. Structured as a table of matchers so a
 * future LLM-backed engine can replace `resolve()` without touching the
 * routes/controllers that call it.
 */
const commands: Array<{ match: (text: string) => boolean; handle: Handler }> = [
  {
    match: (t) => t === "hello" || t === "hi" || t.startsWith("hello "),
    handle: () => "Hello. JARVIS online and at your service.",
  },
  {
    match: (t) => t.includes("who are you"),
    handle: () =>
      "I am JARVIS — Just A Rather Very Intelligent System. I monitor and assist with your operations.",
  },
  {
    match: (t) => t.includes("system status"),
    handle: async () => {
      const s = await getSystemSnapshot();
      return `All systems nominal. CPU at ${s.cpu.usage}%, memory at ${s.memory.percentage}%, disk at ${s.disk.percentage}%. Overall load: ${s.load.label}.`;
    },
  },
  {
    match: (t) => t.includes("cpu"),
    handle: async () => {
      const s = await getSystemSnapshot();
      return `Current CPU usage is ${s.cpu.usage}%.`;
    },
  },
  {
    match: (t) => t.includes("memory") || t.includes("ram"),
    handle: async () => {
      const s = await getSystemSnapshot();
      return `Memory usage is ${s.memory.percentage}% — ${s.memory.used}GB of ${s.memory.total}GB in use.`;
    },
  },
  {
    match: (t) => t.includes("disk") || t.includes("storage"),
    handle: async () => {
      const s = await getSystemSnapshot();
      return `Disk usage is ${s.disk.percentage}% — ${s.disk.used}GB of ${s.disk.total}GB used.`;
    },
  },
  {
    match: (t) => t.includes("weather"),
    handle: async () => {
      const w = await getWeather();
      return `It's currently ${w.temperature}°C and ${w.condition.toLowerCase()} in ${w.location}, feels like ${w.feelsLike}°C. Humidity ${w.humidity}%, wind ${w.windSpeed} m/s.`;
    },
  },
  {
    match: (t) => t.includes("time") && !t.includes("uptime"),
    handle: () =>
      `The current time is ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}.`,
  },
  {
    match: (t) => t.includes("date"),
    handle: () =>
      `Today is ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}.`,
  },
  {
    match: (t) => t.includes("uptime"),
    handle: () => `I have been running for ${getStatus().uptime} seconds.`,
  },
  {
    match: (t) => t.includes("help"),
    handle: () =>
      "Available commands: hello, who are you, system status, cpu usage, memory usage, disk usage, weather, time, date, uptime, clear, help.",
  },
  {
    match: (t) => t.includes("clear"),
    handle: () => "Console cleared.",
  },
];

function fallback(input: string): string {
  return `I'm not certain how to help with "${input}" yet. Try "help" to see what I can do.`;
}

/** Resolves free-text input to a reply. Shared by /api/chat and /api/command. */
export async function resolveCommand(input: string): Promise<string> {
  const text = input.trim().toLowerCase();
  const found = commands.find((c) => c.match(text));
  if (!found) return fallback(input.trim());
  return found.handle();
}

/** Chat-flavored wrapper: same engine, contract-shaped envelope. */
export async function chat(message: string): Promise<AssistantReply> {
  const reply = await resolveCommand(message);
  return { reply, state: "idle" };
}
