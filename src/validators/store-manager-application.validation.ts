
import { z } from "zod";

export const storeManagerApplicationSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(3, "Store name must be at least 3 characters.")
    .max(100, "Store name cannot exceed 100 characters."),

  storeSlug: z
    .string()
    .trim()
    .min(3, "Store slug must be at least 3 characters.")
    .max(100, "Store slug cannot exceed 100 characters.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and hyphens only."
    ),

  storeDescription: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters.")
    .max(1000, "Description cannot exceed 1000 characters."),

  logo: z
    .string()
    .trim()
    .url("Please provide a valid logo URL.")
    .optional()
    .or(z.literal("")),

  banner: z
    .string()
    .trim()
    .url("Please provide a valid banner URL.")
    .optional()
    .or(z.literal("")),

  address: z.object({
    street: z
      .string()
      .trim()
      .min(3, "Street address is required."),

    city: z
      .string()
      .trim()
      .min(2, "City is required."),

    country: z
      .string()
      .trim()
      .min(2, "Country is required."),

    postalCode: z
      .string()
      .trim()
      .optional(),
  }),

  phone: z
    .string()
    .trim()
    .min(7, "Please provide a valid phone number.")
    .max(20, "Phone number is too long."),

  email: z
    .string()
    .trim()
    .email("Please provide a valid store email.")
    .optional()
    .or(z.literal("")),
});

export const updateStoreManagerApplicationStatusSchema =
  z.object({
    status: z.enum(["approved", "rejected"]),

    rejectionReason: z
      .string()
      .trim()
      .max(500, "Rejection reason is too long.")
      .optional(),
  });

export type StoreManagerApplicationInput = z.infer<
  typeof storeManagerApplicationSchema
>;

export type UpdateStoreManagerApplicationStatusInput =
  z.infer<
    typeof updateStoreManagerApplicationStatusSchema
  >;
