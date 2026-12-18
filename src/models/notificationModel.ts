import { Schema, model, type Types } from "mongoose";

export const NOTIFICATION_CHANNELS = ["email", "in_app"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_STATUSES = ["queued", "processing", "sent", "delivered", "failed"] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];

export interface INotification {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  apiKeyId: Types.ObjectId;
  channel: NotificationChannel;
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  status: NotificationStatus;
  attempts: number;
  lastError?: string;
  idempotencyKey?: string;
  requestHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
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
    },
    apiKeyId: {
      type: Schema.Types.ObjectId,
      ref: "ApiKey",
      required: true,
    },
    channel: {
      type: String,
      enum: NOTIFICATION_CHANNELS,
      required: true,
    },
    to: {
      type: String,
      required: true,
      trim: true,
      maxlength: 320,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    body: {
      type: String,
      required: true,
      maxlength: 10000,
    },
    data: {
      type: Schema.Types.Mixed,
    },
    status: {
      type: String,
      enum: NOTIFICATION_STATUSES,
      default: "queued",
    },
    attempts: {
      type: Number,
      default: 0,
    },
    lastError: {
      type: String,
    },
    idempotencyKey: {
      type: String,
      maxlength: 255,
    },
    // sha256 of the request body, to detect an idempotency key reused for a different request
    requestHash: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

// Project's notification log, newest first
notificationSchema.index({ projectId: 1, createdAt: -1 });

// Same idempotency key can't be used twice in one project; notifications without a key are ignored
notificationSchema.index(
  { projectId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } },
);

export const Notification = model<INotification>("Notification", notificationSchema);
