import type { Request, Response } from "express";
import mongoose, { type HydratedDocument } from "mongoose";
import { Project, type IProject } from "../models/projectModel.js";
import { ApiKey } from "../models/apiKeyModel.js";
import {
  createProjectSchema,
  updateProjectSchema,
  type CreateProjectInput,
  type UpdateProjectInput,
} from "../validators/projectValidator.js";
import { isObjectId } from "../utils/objectId.js";
import { serverError } from "../utils/serverError.js";

type WorkspaceParams = { workspaceId: string };
type ProjectParams = { workspaceId: string; projectId: string };

const toProjectResponse = (project: HydratedDocument<IProject>) => ({
  id: project._id.toString(),
  workspaceId: project.workspaceId.toString(),
  name: project.name,
  description: project.description ?? "",
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
});

export const createProject = async (
  req: Request<WorkspaceParams, {}, CreateProjectInput>,
  res: Response,
) => {
  try {
    const parsed = createProjectSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
    }

    const project = await Project.create({
      workspaceId: req.params.workspaceId,
      name: parsed.data.name,
      description: parsed.data.description,
      createdBy: req.userId,
    });

    return res.status(201).json({
      success: true,
      message: "Project Created Successfully",
      project: toProjectResponse(project),
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const getProjects = async (req: Request<WorkspaceParams>, res: Response) => {
  try {
    const projects = await Project.find({ workspaceId: req.params.workspaceId }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: "Projects fetched Successfully",
      projects: projects.map(toProjectResponse),
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const getProject = async (req: Request<ProjectParams>, res: Response) => {
  try {
    const { workspaceId, projectId } = req.params;
    if (!isObjectId(projectId)) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    // workspaceId in the filter stops access to another workspace's project
    const project = await Project.findOne({ _id: projectId, workspaceId });
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Project fetched Successfully",
      project: toProjectResponse(project),
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const updateProject = async (
  req: Request<ProjectParams, {}, UpdateProjectInput>,
  res: Response,
) => {
  try {
    const { workspaceId, projectId } = req.params;
    if (!isObjectId(projectId)) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    const parsed = updateProjectSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
    }

    const { name, description } = parsed.data;

    const project = await Project.findOneAndUpdate(
      { _id: projectId, workspaceId },
      {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
      },
      { returnDocument: "after", runValidators: true },
    );
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Project Updated Successfully",
      project: toProjectResponse(project),
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const deleteProject = async (req: Request<ProjectParams>, res: Response) => {
  try {
    const { workspaceId, projectId } = req.params;
    if (!isObjectId(projectId)) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    // Project and its keys are removed together, so no key outlives its project
    const deleted = await mongoose.connection.transaction(async (session) => {
      const project = await Project.findOneAndDelete({ _id: projectId, workspaceId }, { session });
      if (!project) return null;

      await ApiKey.deleteMany({ projectId }, { session });
      return project;
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Project Deleted Successfully",
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};
