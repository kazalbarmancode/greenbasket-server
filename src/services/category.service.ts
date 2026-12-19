
import { ObjectId } from "mongodb";

import {
  getAllCategoriesModel,
  getActiveCategoriesModel,
  createCategoryModel,
  getCategoryByIdModel,
  getCategoryBySlugForAdminModel,
  updateCategoryModel,
  deactivateCategoryModel,
  activateCategoryModel,
} from "../models/category.model.js";

import type { Category } from "../types/category.js";

import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../validators/category.validation.js";

// Get all categories (Admin)
export const getAllCategoriesService = async () => {
  return getAllCategoriesModel();
};

// Get active categories (Public)
export const getActiveCategoriesService = async () => {
  return getActiveCategoriesModel();
};

// Create category
export const createCategoryService = async (
  input: CreateCategoryInput
) => {
  const existingCategory = await getCategoryBySlugForAdminModel(
    input.slug
  );

  if (existingCategory) {
    throw new Error("A category with this slug already exists.");
  }

  if (input.parentCategoryId) {
    if (!ObjectId.isValid(input.parentCategoryId)) {
      throw new Error("Invalid parent category ID.");
    }

    const parentCategory = await getCategoryByIdModel(
      new ObjectId(input.parentCategoryId)
    );

    if (!parentCategory || !parentCategory.isActive) {
      throw new Error("Parent category not found or inactive.");
    }
  }

  const category: Category = {
    name: input.name,
    slug: input.slug,
    description: input.description,
    image: input.image,
    parentCategoryId: input.parentCategoryId
      ? new ObjectId(input.parentCategoryId)
      : null,
    isActive: true,
    sortOrder: input.sortOrder,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await createCategoryModel(category);

  return {
    _id: result.insertedId,
    ...category,
  };
};

// Update category
export const updateCategoryService = async (
  categoryId: string,
  input: UpdateCategoryInput
) => {
  if (!ObjectId.isValid(categoryId)) {
    throw new Error("Invalid category ID.");
  }

  const objectId = new ObjectId(categoryId);

  const existingCategory = await getCategoryByIdModel(objectId);

  if (!existingCategory) {
    throw new Error("Category not found.");
  }

  if (input.slug && input.slug !== existingCategory.slug) {
    const duplicate = await getCategoryBySlugForAdminModel(input.slug);

    if (duplicate) {
      throw new Error("A category with this slug already exists.");
    }
  }

  if (input.parentCategoryId !== undefined) {
    if (input.parentCategoryId === categoryId) {
      throw new Error("A category cannot be its own parent.");
    }

    if (input.parentCategoryId !== null) {
      if (!ObjectId.isValid(input.parentCategoryId)) {
        throw new Error("Invalid parent category ID.");
      }

      const parent = await getCategoryByIdModel(
        new ObjectId(input.parentCategoryId)
      );

      if (!parent || !parent.isActive) {
        throw new Error("Parent category not found or inactive.");
      }
    }
  }

  const updateData: Partial<Category> = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.slug !== undefined && { slug: input.slug }),
    ...(input.description !== undefined && {
      description: input.description,
    }),
    ...(input.image !== undefined && { image: input.image }),
    ...(input.sortOrder !== undefined && {
      sortOrder: input.sortOrder,
    }),
    ...(input.parentCategoryId !== undefined && {
      parentCategoryId: input.parentCategoryId
        ? new ObjectId(input.parentCategoryId)
        : null,
    }),
    updatedAt: new Date(),
  };

  const result = await updateCategoryModel(objectId, updateData);

  if (!result.matchedCount) {
    throw new Error("Category not found.");
  }

  return getCategoryByIdModel(objectId);
};

// Deactivate category
export const deactivateCategoryService = async (
  categoryId: string
) => {
  if (!ObjectId.isValid(categoryId)) {
    throw new Error("Invalid category ID.");
  }

  const objectId = new ObjectId(categoryId);

  const result = await deactivateCategoryModel(objectId);

  if (!result.matchedCount) {
    throw new Error("Category not found.");
  }

  return {
    success: true,
    message: "Category deactivated successfully.",
  };
};

// Activate category
export const activateCategoryService = async (
  categoryId: string
) => {
  if (!ObjectId.isValid(categoryId)) {
    throw new Error("Invalid category ID.");
  }

  const objectId = new ObjectId(categoryId);

  const existingCategory = await getCategoryByIdModel(objectId);

  if (!existingCategory) {
    throw new Error("Category not found.");
  }

  if (existingCategory.isActive) {
    throw new Error("Category is already active.");
  }

  const result = await activateCategoryModel(objectId);

  if (!result.matchedCount) {
    throw new Error("Category not found.");
  }

  return {
    success: true,
    message: "Category activated successfully.",
  };
};
