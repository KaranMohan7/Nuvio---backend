import { Router } from "express";
import { getApiKeyInfo } from "../controllers/publicApiController.js";
import { createNotification, getNotification } from "../controllers/notificationController.js";
import { requireApiKey } from "../middlewares/requireApiKey.js";

// Public API for developers' servers: authenticated by API key, not by cookie
const publicApiRouter = Router();

publicApiRouter.use(requireApiKey);

publicApiRouter.get("/me", getApiKeyInfo);
publicApiRouter.post("/notifications", createNotification);
publicApiRouter.get("/notifications/:notificationId", getNotification);

export default publicApiRouter;
