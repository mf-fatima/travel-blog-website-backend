import { z } from "zod";

// -----------------------------
// Reusable fields
// -----------------------------
const objectIdPattern = /^[0-9a-fA-F]{24}$/;

// Helper: tags can be array or comma-separated string
const tagsSchema = z
  .union([
    z.array(z.string().trim().min(1)),
    z.string().trim().min(1)  // "tag1, tag2"
  ])
  .optional();

// -----------------------------
// CREATE BLOG VALIDATION
// -----------------------------
// ❗ No coverImage/images here because they come from multipart/form-data
// ❗ No author (taken from req.user)
// ❗ No status (author cannot set approved/rejected)
// ❗ No slug (auto-generated)
export const createBlogSchema = z.object({
  body: z.object({
    title: z.string({ required_error: "Title is required" })
      .min(3, "Title must be at least 3 characters"),

    content: z.string({ required_error: "Content is required" })
      .min(10, "Content must be at least 10 characters"),

    category: z.string({ required_error: "Category is required" })
      .regex(objectIdPattern, "Invalid category ID"),

    tags: tagsSchema,

    metaTitle: z.string().trim().optional(),
    metaDescription: z.string().trim().optional(),
  })
});

// -----------------------------
// UPDATE BLOG VALIDATION
// -----------------------------
// ❗ user cannot edit slug or author
// ❗ coverImage/images not validated (multipart uploads)
// ❗ status not editable by author (admin only uses separate routes)
export const updateBlogSchema = z.object({
  body: z.object({
    title: z.string().min(3).optional(),

    content: z.string().min(10).optional(),

    category: z.string()
      .regex(objectIdPattern, "Invalid category ID")
      .optional(),

    tags: tagsSchema,

    metaTitle: z.string().trim().optional(),
    metaDescription: z.string().trim().optional(),
  })
});
