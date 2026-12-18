import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";
import { ACCESS_TOKEN_MAX_AGE_MS, signAccessToken } from "./jwt.js";

export const AUTH_COOKIE = "nuvio_token";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

export const setAuthCookie = (res: Response, userId: string): void => {
  res.cookie(AUTH_COOKIE, signAccessToken(userId), {
    ...cookieOptions,
    maxAge: ACCESS_TOKEN_MAX_AGE_MS,
  });
};

export const clearAuthCookie = (res: Response): void => {
  res.clearCookie(AUTH_COOKIE, cookieOptions);
};
