import { z } from "zod";

// 🔹 Helper: no special characters except letters, numbers, hyphens
const slugRegex = /^[a-z0-9-]+$/;

export const createCategorySchema = z.object({
  name: z
    .string({ required_error: "Category name is required" })
    .min(2, "Name must be at least 2 characters"),

  description: z
    .string()
    .optional(),

  // ❗ slug is optional because backend auto-generates it
  slug: z
    .string()
    .optional()
    .refine((val) => !val || slugRegex.test(val), {
      message: "Slug must contain only lowercase letters, numbers, and hyphens",
    }),
});

export const updateCategorySchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .optional(),

  description: z.string().optional(),

  slug: z
    .string()
    .optional()
    .refine((val) => !val || slugRegex.test(val), {
      message: "Slug must contain only lowercase letters, numbers, and hyphens",
    }),
});
