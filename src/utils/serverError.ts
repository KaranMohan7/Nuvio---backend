import type { Response } from "express";
import { env } from "../config/env.js";

export const serverError = (res: Response, error: unknown) => {
  console.error(error);
  const message =
    error instanceof Error && env.NODE_ENV !== "production"
      ? error.message
      : "Internal server error";
  return res.status(500).json({ success: false, message });
};
