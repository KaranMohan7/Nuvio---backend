import type { Request, Response } from "express";
import { Project } from "../models/projectModel.js";
import { serverError } from "../utils/serverError.js";

export const getApiKeyInfo = async (req: Request, res: Response) => {
  try {
    if (!req.apiKey) {
      return res.status(401).json({ success: false, message: "Invalid API key" });
    }

    const project = await Project.findById(req.apiKey.projectId);
    if (!project) {
      return res.status(401).json({ success: false, message: "Invalid API key" });
    }

    return res.status(200).json({
      success: true,
      message: "API key is valid",
      apiKeyId: req.apiKey.id,
      project: { id: project._id.toString(), name: project.name },
      workspaceId: req.apiKey.workspaceId,
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};
