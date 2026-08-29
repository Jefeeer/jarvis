import type { Request, Response } from "express";
import { getSystemSnapshot } from "../services/systemService.js";

export async function getSystem(_req: Request, res: Response): Promise<void> {
  const snapshot = await getSystemSnapshot();
  res.json(snapshot);
}
