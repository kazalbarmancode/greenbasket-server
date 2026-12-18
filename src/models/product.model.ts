import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";
import type { Product } from "../types/product.js";

const COLLECTION = "products";

// Create Product
export const createProductModel = async (product: Product) => {
  const db = getDB();

  return await db.collection(COLLECTION).insertOne(product);
};

// Get Featured Products
export const getFeaturedProductsModel = async () => {
  const db = getDB();

  return await db.collection(COLLECTION).aggregate([
    {
      $match: {
        isActive: true,
        isFeatured: true,
      },
    },
    {
      $lookup: {
        from: "stores",
        localField: "storeId",
        foreignField: "_id",
        as: "store",
      },
    },
    {
      $lookup: {
        from: "categories",
        localField: "categoryId",
        foreignField: "_id",
        as: "category",
      },
    },
    {
      $unwind: {
        path: "$store",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $unwind: {
        path: "$category",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $sort: { createdAt: -1 },
    },
    {
      $limit: 8,
    },
    {
      $project: {
        name: 1,
        slug: 1,
        description: 1,
        image: 1,
        price: 1,
        discountPrice: 1,
        unit: 1,
        stock: 1,
        storeName: "$store.name",
        categoryName: "$category.name",
        availability: { $gt: ["$stock", 0] },
      },
    },
  ]).toArray();
};

// Find Product By Slug
export const getProductBySlugModel = async (slug: string) => {
  const db = getDB();

  return await db.collection(COLLECTION).findOne({ slug });
};