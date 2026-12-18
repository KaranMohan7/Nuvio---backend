import type { Request, Response } from "express";
import mongoose, { type HydratedDocument } from "mongoose";
import { ApiKey, type IApiKey } from "../models/apiKeyModel.js";
import { createApiKeySchema, type CreateApiKeyInput } from "../validators/apiKeyValidator.js";
import { generateApiKey } from "../utils/apiKey.js";
import { isObjectId } from "../utils/objectId.js";
import { serverError } from "../utils/serverError.js";

type ProjectParams = { workspaceId: string; projectId: string };
type KeyParams = ProjectParams & { keyId: string };

const MAX_ACTIVE_KEYS_PER_PROJECT = 5;

const toApiKeyResponse = (key: HydratedDocument<IApiKey>) => ({
  id: key._id.toString(),
  name: key.name,
  hint: `${key.keyPrefix}...${key.lastFour}`,
  status: key.revokedAt ? "revoked" : "active",
  lastUsedAt: key.lastUsedAt ?? null,
  revokedAt: key.revokedAt ?? null,
  createdAt: key.createdAt,
});

export const createApiKey = async (
  req: Request<ProjectParams, {}, CreateApiKeyInput>,
  res: Response,
) => {
  try {
    const parsed = createApiKeySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
    }

    const { workspaceId, projectId } = req.params;

    const activeKeys = await ApiKey.countDocuments({ projectId, revokedAt: null });
    if (activeKeys >= MAX_ACTIVE_KEYS_PER_PROJECT) {
      return res.status(400).json({
        success: false,
        message: `A project can have at most ${MAX_ACTIVE_KEYS_PER_PROJECT} active keys, revoke one first`,
      });
    }

    const { rawKey, keyHash, keyPrefix, lastFour } = generateApiKey();

    const key = await ApiKey.create({
      workspaceId,
      projectId,
      name: parsed.data.name,
      keyHash,
      keyPrefix,
      lastFour,
      createdBy: req.userId,
    });

    return res.status(201).json({
      success: true,
      message: "API Key Created Successfully. Copy it now, it won't be shown again",
      apiKey: { ...toApiKeyResponse(key), key: rawKey },
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const getApiKeys = async (req: Request<ProjectParams>, res: Response) => {
  try {
    const keys = await ApiKey.find({ projectId: req.params.projectId }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "API Keys fetched Successfully",
      apiKeys: keys.map(toApiKeyResponse),
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const revokeApiKey = async (req: Request<KeyParams>, res: Response) => {
  try {
    const { projectId, keyId } = req.params;
    if (!isObjectId(keyId)) {
      return res.status(404).json({ success: false, message: "API key not found" });
    }

    const key = await ApiKey.findOne({ _id: keyId, projectId });
    if (!key) {
      return res.status(404).json({ success: false, message: "API key not found" });
    }
    if (key.revokedAt) {
      return res.status(400).json({ success: false, message: "API key is already revoked" });
    }

    key.revokedAt = new Date();
    await key.save();

    return res.status(200).json({
      success: true,
      message: "API Key Revoked Successfully",
      apiKey: toApiKeyResponse(key),
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const regenerateApiKey = async (req: Request<KeyParams>, res: Response) => {
  try {
    const { workspaceId, projectId, keyId } = req.params;
    if (!isObjectId(keyId)) {
      return res.status(404).json({ success: false, message: "API key not found" });
    }

    const oldKey = await ApiKey.findOne({ _id: keyId, projectId });
    if (!oldKey) {
      return res.status(404).json({ success: false, message: "API key not found" });
    }
    if (oldKey.revokedAt) {
      return res.status(400).json({ success: false, message: "Cannot regenerate a revoked key" });
    }

    const { rawKey, keyHash, keyPrefix, lastFour } = generateApiKey();

    // Old key stops working and new key starts working in the same instant
    const newKey = await mongoose.connection.transaction(async (session) => {
      oldKey.revokedAt = new Date();
      await oldKey.save({ session });

      const [created] = await ApiKey.create(
        [
          {
            workspaceId,
            projectId,
            name: oldKey.name,
            keyHash,
            keyPrefix,
            lastFour,
            createdBy: req.userId,
          },
        ],
        { session },
      );
      if (!created) throw new Error("API key was not created");
      return created;
    });

    return res.status(201).json({
      success: true,
      message: "API Key Regenerated Successfully. Copy it now, it won't be shown again",
      apiKey: { ...toApiKeyResponse(newKey), key: rawKey },
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};
