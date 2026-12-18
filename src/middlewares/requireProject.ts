import type { NextFunction, Request, Response } from "express";
import { Project } from "../models/projectModel.js";
import { isObjectId } from "../utils/objectId.js";
import { serverError } from "../utils/serverError.js";

// Runs after requireWorkspaceRole: confirms the project belongs to that workspace
export const requireProject = async (
  req: Request<{ workspaceId: string; projectId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { workspaceId, projectId } = req.params;

    if (!isObjectId(projectId)) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    const exists = await Project.exists({ _id: projectId, workspaceId });
    if (!exists) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    next();
  } catch (error: unknown) {
    return serverError(res, error);
  }
};
