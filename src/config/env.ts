import "dotenv/config";
import { z } from "zod";

// Describes what a valid .env must contain.
// Every value in process.env is a string (or undefined), so Zod checks them
// and converts them into the types the rest of the app expects.
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  // z.coerce turns the string "4000" into the number 4000 before checking it
  PORT: z.coerce.number().int().positive().default(4000),

  MONGODB_URI: z
    .string()
    .startsWith("mongodb", "MONGODB_URI must start with mongodb:// or mongodb+srv://"),

  REDIS_URL: z.url().default("redis://localhost:6379"),

  CLIENT_URL: z.url().default("http://localhost:5173"),

  // Used to sign login tokens. A short secret can be brute-forced, so require 32+ characters.
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters long"),
  JWT_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(7),

  // Optional so the server still runs before Google login is set up
  GOOGLE_CLIENT_ID: z.string().optional(),
});

// The TypeScript type is generated from the schema, so the two can never drift apart.
export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:\n" + z.prettifyError(parsed.error));
  process.exit(1);
}

export const env: Env = parsed.data;
