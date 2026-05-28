import { z } from "zod";

export const uploadAvatarSchema = z.object({
  assistantSlug: z.string().min(2).optional(),
});
