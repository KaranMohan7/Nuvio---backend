import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Workspace } from "../models/workspaceModel.js";
import { WorkspaceMember } from "../models/workspaceMemberModel.js";
import { workspaceSchema, type WorkspaceInput } from "../validators/workspaceValidator.js";
import { serverError } from "../utils/serverError.js";

export const createWorkspace = async (
  req: Request<{}, {}, WorkspaceInput>,
  res: Response,
) => {
  try {
    const parsed = workspaceSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
    }

    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Not authorized, please login" });
    }

    // Both writes succeed together or neither is saved
    const workspace = await mongoose.connection.transaction(async (session) => {
      const [created] = await Workspace.create([{ name: parsed.data.name, createdBy: userId }], {
        session,
      });
      if (!created) throw new Error("Workspace was not created");

      await WorkspaceMember.create([{ workspaceId: created._id, userId, role: "owner" }], {
        session,
      });
      return created;
    });

    return res.status(201).json({
      success: true,
      message: "Workspace Created Successfully",
      workspace: {
        id: workspace._id.toString(),
        name: workspace.name,
        role: "owner",
        createdAt: workspace.createdAt,
      },
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const getMyWorkspaces = async (req: Request, res: Response) => {
  try {
    const memberships = await WorkspaceMember.find({ userId: req.userId }).lean();

    const workspaces = await Workspace.find({
      _id: { $in: memberships.map((m) => m.workspaceId) },
    })
      .sort({ createdAt: -1 })
      .lean();

    const roleByWorkspace = new Map(memberships.map((m) => [m.workspaceId.toString(), m.role]));

    return res.status(200).json({
      success: true,
      message: "Workspaces fetched Successfully",
      workspaces: workspaces.map((w) => ({
        id: w._id.toString(),
        name: w.name,
        role: roleByWorkspace.get(w._id.toString()),
        createdAt: w.createdAt,
      })),
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const getWorkspace = async (req: Request<{ workspaceId: string }>, res: Response) => {
  try {
    const workspace = await Workspace.findById(req.params.workspaceId);
    if (!workspace) {
      return res.status(404).json({ success: false, message: "Workspace not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Workspace fetched Successfully",
      workspace: {
        id: workspace._id.toString(),
        name: workspace.name,
        role: req.workspaceRole,
        createdAt: workspace.createdAt,
      },
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const updateWorkspace = async (
  req: Request<{ workspaceId: string }, {}, WorkspaceInput>,
  res: Response,
) => {
  try {
    const parsed = workspaceSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
    }

    const workspace = await Workspace.findByIdAndUpdate(
      req.params.workspaceId,
      { name: parsed.data.name },
      { returnDocument: "after", runValidators: true },
    );
    if (!workspace) {
      return res.status(404).json({ success: false, message: "Workspace not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Workspace Updated Successfully",
      workspace: {
        id: workspace._id.toString(),
        name: workspace.name,
        role: req.workspaceRole,
        createdAt: workspace.createdAt,
      },
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};
