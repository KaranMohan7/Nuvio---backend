import { Router } from "express";
import {
  createProject,
  getProject,
  getProjects,
  deleteProject,
  updateProject,
} from "../controllers/projectController.js";
import { requireWorkspaceRole } from "../middlewares/requireWorkspaceRole.js";
import apiKeyRouter from "./apiKeyRouter.js";

// mergeParams: lets these routes read :workspaceId from the parent router's path
const projectRouter = Router({ mergeParams: true });

projectRouter.post("/", requireWorkspaceRole("owner", "admin"), createProject);
projectRouter.get("/", requireWorkspaceRole(), getProjects);
projectRouter.get("/:projectId", requireWorkspaceRole(), getProject);
projectRouter.patch("/:projectId", requireWorkspaceRole("owner", "admin"), updateProject);
projectRouter.delete("/:projectId", requireWorkspaceRole("owner", "admin"), deleteProject);

projectRouter.use("/:projectId/api-keys", apiKeyRouter);

export default projectRouter;
