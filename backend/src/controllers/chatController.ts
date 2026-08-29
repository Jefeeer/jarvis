import type { Request, Response } from "express";
import { chat, resolveCommand } from "../services/assistantService.js";
import { incrementCommands } from "../services/statusService.js";

export async function postChat(req: Request, res: Response): Promise<void> {
  const message = typeof req.body?.message === "string" ? req.body.message : "";
  if (!message.trim()) {
    res.status(400).json({ error: "message is required" });
    return;
  }
  const { reply, state } = await chat(message);
  incrementCommands();
  res.json({ reply, timestamp: new Date().toISOString(), state });
}

export async function postCommand(req: Request, res: Response): Promise<void> {
  const command = typeof req.body?.command === "string" ? req.body.command : "";
  if (!command.trim()) {
    res.status(400).json({ error: "command is required" });
    return;
  }
  const result = await resolveCommand(command);
  incrementCommands();
  res.json({
    success: true,
    command,
    result,
    timestamp: new Date().toISOString(),
  });
}
