import crypto from "node:crypto";
import type { Request, Response } from "express";
import { mongo, type HydratedDocument } from "mongoose";
import { Notification, type INotification } from "../models/notificationModel.js";
import {
  createNotificationSchema,
  idempotencyKeySchema,
  type CreateNotificationInput,
} from "../validators/notificationValidator.js";
import { serverError } from "../utils/serverError.js";
import { isObjectId } from "../utils/objectId.js";

const hashRequest = (input: CreateNotificationInput): string =>
  crypto.createHash("sha256").update(JSON.stringify(input)).digest("hex");

const toNotificationResponse = (notification: HydratedDocument<INotification>) => ({
  id: notification._id.toString(),
  status: notification.status,
  channel: notification.channel,
  createdAt: notification.createdAt,
});

// Returns the earlier notification for this key, or a 409 if the key was used for a different request
const replayIdempotentRequest = async (
  res: Response,
  projectId: string,
  idempotencyKey: string,
  requestHash: string,
) => {
  const existing = await Notification.findOne({ projectId, idempotencyKey }).select("+requestHash");
  if (!existing) return null;

  if (existing.requestHash !== requestHash) {
    return res.status(409).json({
      success: false,
      message: "Idempotency-Key was already used for a different request",
    });
  }

  return res.status(202).json({
    success: true,
    message: "Notification already accepted for this Idempotency-Key",
    notification: toNotificationResponse(existing),
  });
};

export const createNotification = async (
  req: Request<{}, {}, CreateNotificationInput>,
  res: Response,
) => {
  try {
    if (!req.apiKey) {
      return res.status(401).json({ success: false, message: "Invalid API key" });
    }
    const { projectId, workspaceId, id: apiKeyId } = req.apiKey;

    const parsed = createNotificationSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
    }

    let idempotencyKey: string | undefined;
    const rawIdempotencyKey = req.header("Idempotency-Key");
    if (rawIdempotencyKey !== undefined) {
      const keyResult = idempotencyKeySchema.safeParse(rawIdempotencyKey);
      if (!keyResult.success) {
        return res.status(400).json({
          success: false,
          message: keyResult.error.issues[0]?.message ?? "Invalid Idempotency-Key",
        });
      }
      idempotencyKey = keyResult.data;
    }

    const requestHash = hashRequest(parsed.data);

    if (idempotencyKey) {
      const replayed = await replayIdempotentRequest(res, projectId, idempotencyKey, requestHash);
      if (replayed) return replayed;
    }

    try {
      const notification = await Notification.create({
        ...parsed.data,
        workspaceId,
        projectId,
        apiKeyId,
        idempotencyKey,
        requestHash,
      });

      return res.status(202).json({
        success: true,
        message: "Notification queued",
        notification: toNotificationResponse(notification),
      });
    } catch (error: unknown) {
      // Two requests with the same key at the same moment: the second one loses the race
      if (idempotencyKey && error instanceof mongo.MongoServerError && error.code === 11000) {
        const replayed = await replayIdempotentRequest(res, projectId, idempotencyKey, requestHash);
        if (replayed) return replayed;
      }
      throw error;
    }
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const getNotification = async (req: Request<{ notificationId: string }>, res: Response) => {
  try {
    if (!req.apiKey) {
      return res.status(401).json({ success: false, message: "Invalid API key" });
    }

    const { notificationId } = req.params;
    if (!isObjectId(notificationId)) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    // projectId from the API key: a key can only read its own project's notifications
    const notification = await Notification.findOne({
      _id: notificationId,
      projectId: req.apiKey.projectId,
    });
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Notification fetched Successfully",
      notification: {
        id: notification._id.toString(),
        channel: notification.channel,
        to: notification.to,
        title: notification.title,
        body: notification.body,
        data: notification.data ?? null,
        status: notification.status,
        attempts: notification.attempts,
        lastError: notification.lastError ?? null,
        idempotencyKey: notification.idempotencyKey ?? null,
        createdAt: notification.createdAt,
        updatedAt: notification.updatedAt,
      },
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};
