import type { NextFunction, Request, Response } from "express";
import { AUTH_COOKIE } from "../utils/authCookie.js";
import { verifyAccessToken } from "../utils/jwt.js";

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token: unknown = req.cookies?.[AUTH_COOKIE];
    if (typeof token !== "string" || !token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, please login",
      });
    }

    const userId = verifyAccessToken(token);
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Session expired or invalid, please login again",
      });
    }

    req.userId = userId;
    next();
  } catch (error: unknown) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
