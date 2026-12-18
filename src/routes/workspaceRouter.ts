import { Router } from "express";
import {
  createWorkspace,
  getMyWorkspaces,
  getWorkspace,
  updateWorkspace,
} from "../controllers/workspaceController.js";
import { requireAuth } from "../middlewares/requireAuth.js";
import projectRouter from "./projectRouter.js";
import { requireWorkspaceRole } from "../middlewares/requireWorkspaceRole.js";

const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

workspaceRouter.post("/", createWorkspace);
workspaceRouter.get("/", getMyWorkspaces);
workspaceRouter.get("/:workspaceId", requireWorkspaceRole(), getWorkspace);
workspaceRouter.patch("/:workspaceId", requireWorkspaceRole("owner", "admin"), updateWorkspace);

workspaceRouter.use("/:workspaceId/projects", projectRouter);

export default workspaceRouter;
