
import { z } from "zod";

const storeAddressSchema = z.object({
  street: z.string().trim().min(3, "Street is required"),
  city: z.string().trim().min(2, "City is required"),
  postalCode: z.string().trim().optional(),
  country: z.string().trim().min(2, "Country is required"),
});

export const createStoreSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Store name must be at least 2 characters")
    .max(100),

  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain lowercase letters, numbers and hyphens only"
    ),

  description: z.string().trim().min(5).max(500),

  logo: z.string().url("Please provide a valid logo URL").optional(),

  banner: z.string().url("Please provide a valid banner URL").optional(),

  managerId: z.string().trim().nullable().optional(),

  address: storeAddressSchema,

  phone: z.string().trim().min(6, "Invalid phone number").max(20),

  email: z.string().email("Invalid email address").optional(),
});

export const updateStoreSchema = createStoreSchema.partial();

export type CreateStoreInput = z.infer<typeof createStoreSchema>;

export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
