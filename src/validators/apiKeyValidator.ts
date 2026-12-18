import { z } from "zod";

export const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Key name is required")
    .max(60, "Key name must be at most 60 characters"),
});

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
