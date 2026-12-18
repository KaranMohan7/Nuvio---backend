import type { NextFunction, Request, Response } from "express";
import { WorkspaceMember, type WorkspaceRole } from "../models/workspaceMemberModel.js";
import { serverError } from "../utils/serverError.js";
import { isObjectId } from "../utils/objectId.js";

// No roles passed = any member is allowed
export const requireWorkspaceRole =
  (...allowedRoles: WorkspaceRole[]) =>
  async (req: Request<{ workspaceId: string }>, res: Response, next: NextFunction) => {
    try {
      const { workspaceId } = req.params;

      // 404 instead of 403 so non-members can't tell whether a workspace exists
      if (!isObjectId(workspaceId)) {
        return res.status(404).json({ success: false, message: "Workspace not found" });
      }

      const membership = await WorkspaceMember.findOne({ workspaceId, userId: req.userId });
      if (!membership) {
        return res.status(404).json({ success: false, message: "Workspace not found" });
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
        return res.status(403).json({
          success: false,
          message: "You don't have permission to do this in this workspace",
        });
      }

      req.workspaceRole = membership.role;
      next();
    } catch (error: unknown) {
      return serverError(res, error);
    }
  };
