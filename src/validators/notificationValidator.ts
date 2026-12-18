import { z } from "zod";

const MAX_DATA_SIZE = 10_000;

const commonFields = {
  title: z
    .string({ error: "title is required and must be a string" })
    .trim()
    .min(1, "title is required")
    .max(200, "title must be at most 200 characters"),
  body: z
    .string({ error: "body is required and must be a string" })
    .min(1, "body is required")
    .max(10_000, "body must be at most 10000 characters"),
  data: z
    .record(z.string(), z.unknown(), { error: "data must be a JSON object" })
    .refine((data) => JSON.stringify(data).length <= MAX_DATA_SIZE, {
      message: `data must be at most ${MAX_DATA_SIZE} characters when serialized`,
    })
    .optional(),
};

const emailNotificationSchema = z.object({
  channel: z.literal("email"),
  to: z
    .string({ error: "to is required and must be an email address" })
    .trim()
    .toLowerCase()
    .pipe(z.email("to must be a valid email address")),
  ...commonFields,
});

const inAppNotificationSchema = z.object({
  channel: z.literal("in_app"),
  to: z
    .string({ error: "to is required and must be your user's id" })
    .trim()
    .min(1, "to must be your user's id")
    .max(255, "to must be at most 255 characters"),
  ...commonFields,
});

// Reads "channel" first, then applies that channel's rules
export const createNotificationSchema = z.discriminatedUnion(
  "channel",
  [emailNotificationSchema, inAppNotificationSchema],
  { error: "channel must be one of: email, in_app" },
);

export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(1, "Idempotency-Key must not be empty")
  .max(255, "Idempotency-Key must be at most 255 characters");

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
