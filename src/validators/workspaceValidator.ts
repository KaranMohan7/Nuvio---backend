import { z } from "zod";

export const workspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required")
    .max(60, "Workspace name must be at most 60 characters"),
});

export type WorkspaceInput = z.infer<typeof workspaceSchema>;
