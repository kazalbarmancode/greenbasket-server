
import { ObjectId } from "mongodb";

import {
  createStoreModel,
  getAllStoresModel,
  getActiveStoresModel,
  getStoreByIdModel,
  getStoreByManagerModel,
  updateStoreModel,
  deactivateStoreModel,
  activateStoreModel,
  updateStoreByManagerModel,
} from "../models/store.model.js";

import { getDB } from "../config/database.js";

import type { Store } from "../types/store.js";

import {
  createStoreSchema,
  updateStoreSchema,
  type CreateStoreInput,
  type UpdateStoreInput,
} from "../validators/store.validation.js";

// Get all stores (Admin)
export const getAllStoresService = async () => {
  return getAllStoresModel();
};

// Get active stores (Public)
export const getActiveStoresService = async () => {
  return getActiveStoresModel();
};

// Get store by ID
export const getStoreByIdService = async (storeId: string) => {
  if (!ObjectId.isValid(storeId)) {
    throw new Error("Invalid store ID.");
  }

  const store = await getStoreByIdModel(new ObjectId(storeId));

  if (!store) {
    throw new Error("Store not found.");
  }

  return store;
};
// Get store by manager
export const getStoreByManagerService = async (
  managerId: string
) => {
  if (!managerId?.trim()) {
    throw new Error("Invalid manager ID.");
  }

  const store = await getStoreByManagerModel(managerId);

  if (!store) {
    throw new Error("No store assigned to this manager.");
  }

  return store;
};

// Create store
export const createStoreService = async (input: CreateStoreInput) => {
  const validatedData = createStoreSchema.parse(input);

  const db = getDB();

  const existingStore = await db.collection<Store>("stores").findOne({
    slug: validatedData.slug,
  });

  if (existingStore) {
    throw new Error("A store with this slug already exists.");
  }

  const store: Store = {
    name: validatedData.name,
    slug: validatedData.slug,
    description: validatedData.description,

    ...(validatedData.logo !== undefined && {
      logo: validatedData.logo,
    }),

    ...(validatedData.banner !== undefined && {
      banner: validatedData.banner,
    }),

    managerId: validatedData.managerId ?? null,

    address: {
      street: validatedData.address.street,
      city: validatedData.address.city,
      country: validatedData.address.country,

      ...(validatedData.address.postalCode !== undefined && {
        postalCode: validatedData.address.postalCode,
      }),
    },

    phone: validatedData.phone,

    ...(validatedData.email !== undefined && {
      email: validatedData.email,
    }),

    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await createStoreModel(store);

  return {
    _id: result.insertedId,
    ...store,
  };
};

// Update store
export const updateStoreService = async (
  storeId: string,
  input: UpdateStoreInput
) => {
  if (!ObjectId.isValid(storeId)) {
    throw new Error("Invalid store ID.");
  }

  const validatedData = updateStoreSchema.parse(input);

  const objectId = new ObjectId(storeId);

  const existingStore = await getStoreByIdModel(objectId);

  if (!existingStore) {
    throw new Error("Store not found.");
  }

  // Check duplicate slug
  if (validatedData.slug && validatedData.slug !== existingStore.slug) {
    const duplicate = await getDB()
      .collection<Store>("stores")
      .findOne({
        slug: validatedData.slug,
        _id: { $ne: objectId },
      });

    if (duplicate) {
      throw new Error("A store with this slug already exists.");
    }
  }

  // Prepare updated address safely
  const updatedAddress = validatedData.address
    ? {
        street:
          validatedData.address.street ??
          existingStore.address.street,

        city:
          validatedData.address.city ??
          existingStore.address.city,

        country:
          validatedData.address.country ??
          existingStore.address.country,

        ...(validatedData.address.postalCode !== undefined
          ? { postalCode: validatedData.address.postalCode }
          : existingStore.address.postalCode !== undefined
            ? { postalCode: existingStore.address.postalCode }
            : {}),
      }
    : undefined;

  const updateData: Partial<Store> = {
    ...(validatedData.name !== undefined && {
      name: validatedData.name,
    }),

    ...(validatedData.slug !== undefined && {
      slug: validatedData.slug,
    }),

    ...(validatedData.description !== undefined && {
      description: validatedData.description,
    }),

    ...(validatedData.logo !== undefined && {
      logo: validatedData.logo,
    }),

    ...(validatedData.banner !== undefined && {
      banner: validatedData.banner,
    }),

    ...(validatedData.managerId !== undefined && {
      managerId: validatedData.managerId,
    }),

    ...(updatedAddress !== undefined && {
      address: updatedAddress,
    }),

    ...(validatedData.phone !== undefined && {
      phone: validatedData.phone,
    }),

    ...(validatedData.email !== undefined && {
      email: validatedData.email,
    }),

    updatedAt: new Date(),
  };

  const result = await updateStoreModel(objectId, updateData);

  if (!result.matchedCount) {
    throw new Error("Store not found.");
  }

  return getStoreByIdModel(objectId);
};

// Deactivate store
export const deactivateStoreService = async (storeId: string) => {
  if (!ObjectId.isValid(storeId)) {
    throw new Error("Invalid store ID.");
  }

  const objectId = new ObjectId(storeId);

  const existingStore = await getStoreByIdModel(objectId);

  if (!existingStore) {
    throw new Error("Store not found.");
  }

  if (!existingStore.isActive) {
    throw new Error("Store is already inactive.");
  }

  const result = await deactivateStoreModel(objectId);

  if (!result.matchedCount) {
    throw new Error("Store not found.");
  }

  return {
    success: true,
    message: "Store deactivated successfully.",
  };
};
// Activate store
export const activateStoreService = async (storeId: string) => {
  if (!ObjectId.isValid(storeId)) {
    throw new Error("Invalid store ID.");
  }

  const objectId = new ObjectId(storeId);

  const existingStore = await getStoreByIdModel(objectId);

  if (!existingStore) {
    throw new Error("Store not found.");
  }

  if (existingStore.isActive) {
    throw new Error("Store is already active.");
  }

  const result = await activateStoreModel(objectId);

  if (!result.matchedCount) {
    throw new Error("Store not found.");
  }

  return {
    success: true,
    message: "Store activated successfully.",
  };
};
// Update own store (Store Manager)
export const updateMyStoreService = async (
  managerId: string,
  input: UpdateStoreInput
) => {
  if (!managerId?.trim()) {
    throw new Error("Invalid manager ID.");
  }

  const existingStore = await getStoreByManagerModel(managerId);

  if (!existingStore) {
    throw new Error("No store assigned to this manager.");
  }

  const validatedData = updateStoreSchema.parse(input);

  // Check duplicate slug
  if (
    validatedData.slug &&
    validatedData.slug !== existingStore.slug
  ) {
    const duplicate = await getDB()
      .collection<Store>("stores")
      .findOne({
        slug: validatedData.slug,
        _id: { $ne: existingStore._id },
      });

    if (duplicate) {
      throw new Error("A store with this slug already exists.");
    }
  }

  // Prepare address safely
  const updatedAddress = validatedData.address
    ? {
        street:
          validatedData.address.street ??
          existingStore.address.street,

        city:
          validatedData.address.city ??
          existingStore.address.city,

        country:
          validatedData.address.country ??
          existingStore.address.country,

        ...(validatedData.address.postalCode !== undefined
          ? { postalCode: validatedData.address.postalCode }
          : existingStore.address.postalCode !== undefined
            ? { postalCode: existingStore.address.postalCode }
            : {}),
      }
    : undefined;

  // Explicit whitelist: managerId and isActive are not editable
  const updateData: Partial<Store> = {
    ...(validatedData.name !== undefined && {
      name: validatedData.name,
    }),

    ...(validatedData.slug !== undefined && {
      slug: validatedData.slug,
    }),

    ...(validatedData.description !== undefined && {
      description: validatedData.description,
    }),

    ...(validatedData.logo !== undefined && {
      logo: validatedData.logo,
    }),

    ...(validatedData.banner !== undefined && {
      banner: validatedData.banner,
    }),

    ...(updatedAddress !== undefined && {
      address: updatedAddress,
    }),

    ...(validatedData.phone !== undefined && {
      phone: validatedData.phone,
    }),

    ...(validatedData.email !== undefined && {
      email: validatedData.email,
    }),
  };

  await updateStoreByManagerModel(managerId, updateData);

  const updatedStore = await getStoreByManagerModel(managerId);

  if (!updatedStore) {
    throw new Error("Store not found.");
  }

  return updatedStore;
};