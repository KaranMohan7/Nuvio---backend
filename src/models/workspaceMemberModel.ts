import { Schema, model, type Types } from "mongoose";

export const WORKSPACE_ROLES = ["owner", "admin", "member"] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export interface IWorkspaceMember {
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  role: WorkspaceRole;
  createdAt: Date;
  updatedAt: Date;
}

const workspaceMemberSchema = new Schema<IWorkspaceMember>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: WORKSPACE_ROLES,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// A user can be in a workspace only once
workspaceMemberSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });
// For "list my workspaces"
workspaceMemberSchema.index({ userId: 1 });

export const WorkspaceMember = model<IWorkspaceMember>("WorkspaceMember", workspaceMemberSchema);
