import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { mongo } from "mongoose";
import { User } from "../models/userModel.js";
import {
  googleLoginSchema,
  loginSchema,
  registerSchema,
  type GoogleLoginInput,
  type LoginInput,
  type RegisterInput,
} from "../validators/authValidator.js";
import { clearAuthCookie, setAuthCookie } from "../utils/authCookie.js";
import { verifyGoogleIdToken } from "../utils/google.js";
import { serverError } from "../utils/serverError.js";
import { env } from "../config/env.js";

const SALT_ROUNDS = 12;

// Compared against when the email doesn't exist, so both failure paths take the same time
const DUMMY_HASH = bcrypt.hashSync("nuvio-dummy-password", SALT_ROUNDS);

export const register = async (
  req: Request<{}, {}, RegisterInput>,
  res: Response,
) => {
  try {
    const parsed = registerSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
    }

    const { name, email, password } = parsed.data;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: existingUser.authProviders.includes("local")
          ? "Email already registered"
          : "Email already registered with Google, please continue with Google",
      });
    }

    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      authProviders: ["local"],
    });

    setAuthCookie(res, user._id.toString());

    return res.status(201).json({
      success: true,
      message: "User Registered Successfully",
      user: { id: user._id.toString(), name: user.name, email: user.email, avatar: user.avatar },
    });
  } catch (error: unknown) {
    // Two identical requests at the same moment can both pass the findOne check
    if (error instanceof mongo.MongoServerError && error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }
    return serverError(res, error);
  }
};

export const login = async (
  req: Request<{}, {}, LoginInput>,
  res: Response,
) => {
  try {
    const parsed = loginSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
    }

    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).select("+password");
    const passwordCheck = await bcrypt.compare(
      password,
      user?.password ?? DUMMY_HASH,
    );

    if (!user || !passwordCheck) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    setAuthCookie(res, user._id.toString());

    return res.status(200).json({
      success: true,
      message: "User Logged in Successfully",
      user: { id: user._id.toString(), name: user.name, email: user.email, avatar: user.avatar },
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const logout = async (_req: Request, res: Response) => {
  try {
    clearAuthCookie(res);
    return res.status(200).json({
      success: true,
      message: "Logout Successfully",
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const checkAuth = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: "User not found, please login again",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User found",
      user: { id: user._id.toString(), name: user.name, email: user.email, avatar: user.avatar },
    });
  } catch (error: unknown) {
    return serverError(res, error);
  }
};

export const googleLogin = async (
  req: Request<{}, {}, GoogleLoginInput>,
  res: Response,
) => {
  try {
    if (!env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({
        success: false,
        message: "Google login is not configured",
      });
    }

    const parsed = googleLoginSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
    }

    const payload = await verifyGoogleIdToken(parsed.data.credential, env.GOOGLE_CLIENT_ID);
    if (!payload) {
      return res.status(401).json({
        success: false,
        message: "Invalid Google credential",
      });
    }

    if (!payload.email || !payload.email_verified) {
      return res.status(401).json({
        success: false,
        message: "Your Google email is not verified",
      });
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase();

    let user = (await User.findOne({ googleId })) ?? (await User.findOne({ email }));
    let isNewUser = false;

    if (!user) {
      user = await User.create({
        name: (payload.name ?? email.split("@")[0] ?? "User").slice(0, 100),
        email,
        googleId,
        avatar: payload.picture,
        authProviders: ["google"],
      });
      isNewUser = true;
    } else if (!user.googleId) {
      // Existing email/password account: link Google to it
      user.googleId = googleId;
      user.authProviders.push("google");
      user.avatar ??= payload.picture;
      await user.save();
    } else if (user.googleId !== googleId) {
      return res.status(409).json({
        success: false,
        message: "This email is linked to a different Google account",
      });
    }

    setAuthCookie(res, user._id.toString());

    return res.status(isNewUser ? 201 : 200).json({
      success: true,
      message: isNewUser ? "User Registered with Google Successfully" : "User Logged in with Google Successfully",
      user: { id: user._id.toString(), name: user.name, email: user.email, avatar: user.avatar },
    });
  } catch (error: unknown) {
    // Two first-time Google logins for the same account at the same moment
    if (error instanceof mongo.MongoServerError && error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Account is being created, please try again",
      });
    }
    return serverError(res, error);
  }
};
