import type { WorkspaceRole } from "../models/workspaceMemberModel.js";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      workspaceRole?: WorkspaceRole;
      apiKey?: {
        id: string;
        projectId: string;
        workspaceId: string;
      };
    }
  }
}

export {};
