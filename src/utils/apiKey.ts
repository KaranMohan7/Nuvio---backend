import crypto from "node:crypto";

export const API_KEY_PREFIX = "nv_sk_";

export const hashApiKey = (rawKey: string): string =>
  crypto.createHash("sha256").update(rawKey).digest("hex");

export const generateApiKey = () => {
  const rawKey = API_KEY_PREFIX + crypto.randomBytes(32).toString("base64url");

  return {
    rawKey,
    keyHash: hashApiKey(rawKey),
    keyPrefix: rawKey.slice(0, API_KEY_PREFIX.length + 4),
    lastFour: rawKey.slice(-4),
  };
};
