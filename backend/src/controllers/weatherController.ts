import type { Request, Response } from "express";
import { getWeather } from "../services/weatherService.js";

export async function getWeatherHandler(_req: Request, res: Response): Promise<void> {
  const weather = await getWeather();
  res.json(weather);
}
