
import { z } from "zod";

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(50),

  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain lowercase letters, numbers and hyphens only"
    ),

  description: z.string().trim().min(5).max(300),

  image: z.string().url("Please provide a valid image URL"),

  parentCategoryId: z.string().nullable().optional(),

  sortOrder: z.number().int().min(0).default(0),
});

export const updateCategorySchema = createCategorySchema
  .omit({ sortOrder: true })
  .partial()
  .extend({
    sortOrder: z.number().int().min(0).optional(),
  });

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
