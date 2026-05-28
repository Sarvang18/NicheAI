import { z } from "zod";

export const createAssistantSchema = z.object({
  slug: z
    .string()
    .min(2, "Slug must be at least 2 characters")
    .max(60, "Slug must be at most 60 characters")
    .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, "Slug must be lowercase alphanumeric with hyphens, not starting/ending with a hyphen"),
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
  category: z
    .string()
    .min(2, "Category must be at least 2 characters")
    .max(30, "Category must be at most 30 characters"),
  description: z
    .string()
    .min(5, "Description must be at least 5 characters")
    .max(300, "Description must be at most 300 characters"),
  systemPrompt: z
    .string()
    .min(10, "System prompt must be at least 10 characters")
    .max(10000, "System prompt must be at most 10000 characters"),
  avatar: z
    .string()
    .min(1, "Avatar emoji is required")
    .max(10, "Avatar must be at most 10 characters"),
  model: z
    .string()
    .optional()
    .default("gemini-1.5-flash"),
  redirectClaude: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  redirectChatgpt: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  redirectGemini: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

export const updateAssistantSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  category: z.string().min(2).max(30).optional(),
  description: z.string().min(5).max(300).optional(),
  systemPrompt: z.string().min(10).max(10000).optional(),
  avatar: z.string().min(1).max(10).optional(),
  model: z.string().optional(),
  redirectClaude: z.string().url().optional().or(z.literal("")),
  redirectChatgpt: z.string().url().optional().or(z.literal("")),
  redirectGemini: z.string().url().optional().or(z.literal("")),
});

export type CreateAssistantInput = z.infer<typeof createAssistantSchema>;
export type UpdateAssistantInput = z.infer<typeof updateAssistantSchema>;
