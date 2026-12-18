import type { NextFunction, Request, Response } from "express";
import { ApiKey } from "../models/apiKeyModel.js";
import { API_KEY_PREFIX, hashApiKey } from "../utils/apiKey.js";
import { serverError } from "../utils/serverError.js";

const LAST_USED_UPDATE_INTERVAL_MS = 60 * 1000;

export const requireApiKey = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // "Bearer" is case-insensitive in the HTTP spec
    const rawKey = req.headers.authorization?.match(/^Bearer\s+(\S+)\s*$/i)?.[1];
    if (!rawKey) {
      return res.status(401).json({
        success: false,
        message: "Missing API key. Send it as: Authorization: Bearer <your_api_key>",
      });
    }

    if (!rawKey.startsWith(API_KEY_PREFIX)) {
      return res.status(401).json({ success: false, message: "Invalid API key" });
    }

    const apiKey = await ApiKey.findOne({ keyHash: hashApiKey(rawKey) });
    if (!apiKey) {
      return res.status(401).json({ success: false, message: "Invalid API key" });
    }

    if (apiKey.revokedAt) {
      return res.status(401).json({ success: false, message: "API key has been revoked" });
    }

    const now = Date.now();
    if (!apiKey.lastUsedAt || now - apiKey.lastUsedAt.getTime() > LAST_USED_UPDATE_INTERVAL_MS) {
      // Not awaited: the request shouldn't wait for a timestamp update
      void ApiKey.updateOne({ _id: apiKey._id }, { lastUsedAt: new Date(now) }).catch(
        (error: unknown) => console.error("Failed to update lastUsedAt", error),
      );
    }

    req.apiKey = {
      id: apiKey._id.toString(),
      projectId: apiKey.projectId.toString(),
      workspaceId: apiKey.workspaceId.toString(),
    };
    next();
  } catch (error: unknown) {
    return serverError(res, error);
  }
};
