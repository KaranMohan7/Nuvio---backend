import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDB = async (): Promise<void> => {
  mongoose.connection.on("connected", () => console.log("MongoDB connected"));
  await mongoose.connect(env.MONGODB_URI, { dbName: "nuvio" });
};
