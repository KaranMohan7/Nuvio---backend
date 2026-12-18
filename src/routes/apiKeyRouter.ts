import { Router } from "express";
import {
  createApiKey,
  getApiKeys,
  regenerateApiKey,
  revokeApiKey,
} from "../controllers/apiKeyController.js";
import { requireWorkspaceRole } from "../middlewares/requireWorkspaceRole.js";
import { requireProject } from "../middlewares/requireProject.js";

const apiKeyRouter = Router({ mergeParams: true });

const canManage = [requireWorkspaceRole("owner", "admin"), requireProject];
const canView = [requireWorkspaceRole(), requireProject];

apiKeyRouter.post("/", ...canManage, createApiKey);
apiKeyRouter.get("/", ...canView, getApiKeys);
apiKeyRouter.delete("/:keyId", ...canManage, revokeApiKey);
apiKeyRouter.post("/:keyId/regenerate", ...canManage, regenerateApiKey);

export default apiKeyRouter;
