import { Schema, model, type Types } from "mongoose";

export interface IApiKey {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  name: string;
  keyHash: string;
  keyPrefix: string;
  lastFour: string;
  createdBy: Types.ObjectId;
  lastUsedAt?: Date;
  revokedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const apiKeySchema = new Schema<IApiKey>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    keyHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    keyPrefix: {
      type: String,
      required: true,
    },
    lastFour: {
      type: String,
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastUsedAt: {
      type: Date,
    },
    revokedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

export const ApiKey = model<IApiKey>("ApiKey", apiKeySchema);
