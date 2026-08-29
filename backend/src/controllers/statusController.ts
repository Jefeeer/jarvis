import type { Request, Response } from "express";
import { getStatus } from "../services/statusService.js";

export function getStatusHandler(_req: Request, res: Response): void {
  res.json(getStatus());
}
