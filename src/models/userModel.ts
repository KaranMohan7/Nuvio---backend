import { Schema, model } from "mongoose";

export type AuthProvider = "local" | "google";

export interface IUser {
  name: string;
  email: string;
  password?: string; // bcrypt hash; missing for Google-only accounts
  googleId?: string;
  avatar?: string;
  authProviders: AuthProvider[];
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      select: false,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true, // only enforce uniqueness on users that have a googleId
    },
    avatar: {
      type: String,
    },
    authProviders: {
      type: [{ type: String, enum: ["local", "google"] }],
      default: ["local"],
    },
  },
  {
    timestamps: true,
  },
);

export const User = model<IUser>("User", userSchema);
