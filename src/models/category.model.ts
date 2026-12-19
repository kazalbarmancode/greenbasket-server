
import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";
import type { Category } from "../types/category.js";

const COLLECTION = "categories";

// Create Category
export const createCategoryModel = async (category: Category) => {
  const db = getDB();

  return db.collection<Category>(COLLECTION).insertOne(category);
};

// Get All Categories
export const getAllCategoriesModel = async () => {
  const db = getDB();

  return db
    .collection<Category>(COLLECTION)
    .find()
    .sort({ sortOrder: 1, createdAt: -1 })
    .toArray();
};

// Get Active Categories
export const getActiveCategoriesModel = async () => {
  const db = getDB();

  return db
    .collection<Category>(COLLECTION)
    .find({ isActive: true })
    .sort({ sortOrder: 1 })
    .toArray();
};

// Get Category By ID
export const getCategoryByIdModel = async (categoryId: ObjectId) => {
  const db = getDB();

  return db.collection<Category>(COLLECTION).findOne({
    _id: categoryId,
  });
};

// Get Category By Slug
export const getCategoryBySlugModel = async (slug: string) => {
  const db = getDB();

  return db.collection<Category>(COLLECTION).findOne({
    slug,
    isActive: true,
  });
};

// Update Category
export const updateCategoryModel = async (
  categoryId: ObjectId,
  updateData: Partial<Category>
) => {
  const db = getDB();

  return db.collection<Category>(COLLECTION).updateOne(
    { _id: categoryId },
    {
      $set: {
        ...updateData,
        updatedAt: new Date(),
      },
    }
  );
};

// Deactivate Category
export const deactivateCategoryModel = async (
  categoryId: ObjectId
) => {
  const db = getDB();

  return db.collection<Category>(COLLECTION).updateOne(
    { _id: categoryId },
    {
      $set: {
        isActive: false,
        updatedAt: new Date(),
      },
    }
  );
};

// Activate Category
export const activateCategoryModel = async (
  categoryId: ObjectId
) => {
  const db = getDB();

  return db.collection<Category>(COLLECTION).updateOne(
    { _id: categoryId },
    {
      $set: {
        isActive: true,
        updatedAt: new Date(),
      },
    }
  );
};

// Check Category Slug (including inactive categories)
export const getCategoryBySlugForAdminModel = async (slug: string) => {
  const db = getDB();

  return db.collection<Category>(COLLECTION).findOne({
    slug,
  });
};
