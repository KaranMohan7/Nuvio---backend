import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const ONE_DAY_SECONDS = 24 * 60 * 60;

export const ACCESS_TOKEN_MAX_AGE_MS = env.JWT_EXPIRES_IN_DAYS * ONE_DAY_SECONDS * 1000;

export const signAccessToken = (userId: string): string =>
  jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN_DAYS * ONE_DAY_SECONDS,
  });

export const verifyAccessToken = (token: string): string | null => {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    return typeof payload === "object" && typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
};
