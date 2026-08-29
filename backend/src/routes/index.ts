import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getHealth } from "../controllers/healthController.js";
import { getSystem } from "../controllers/systemController.js";
import { getStatusHandler } from "../controllers/statusController.js";
import { getWeatherHandler } from "../controllers/weatherController.js";
import { postChat, postCommand } from "../controllers/chatController.js";

const router = Router();

router.get("/health", getHealth);
router.get("/system", asyncHandler(getSystem));
router.get("/status", getStatusHandler);
router.get("/weather", asyncHandler(getWeatherHandler));
router.post("/chat", asyncHandler(postChat));
router.post("/command", asyncHandler(postCommand));

export default router;
