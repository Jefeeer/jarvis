export type AssistantState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "offline"
  | "error";

const processStart = Date.now();
const SESSIONS = 1;

let commandCount = 0;
let assistantState: AssistantState = "idle";

/** Call whenever /api/chat or /api/command successfully handles a request. */
export function incrementCommands(): void {
  commandCount += 1;
}

export function setAssistantState(state: AssistantState): void {
  assistantState = state;
}

export function getStatus() {
  return {
    status: "online" as const,
    uptime: Math.floor((Date.now() - processStart) / 1000),
    sessions: SESSIONS,
    commands: commandCount,
    assistantState,
  };
}
