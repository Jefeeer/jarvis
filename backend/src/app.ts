import { CORS_ORIGIN } from "./config.js";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import routes from "./routes/index.js";

export function createApp() {
  const app = express();

  // Allow the Vite dev frontend; permissive for local dev (curl, other ports).
  app.use(
    cors({
      origin: [CORS_ORIGIN, "http://localhost:5173", "http://127.0.0.1:5173"],
    })
  );
  app.use(express.json());

  app.use("/api", routes);

  // 404 for anything unmatched.
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Not found" });
  });

  // Centralized error handler. Logs server-side; never leaks stack to client.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[error]", err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
