import { ObjectId } from "mongodb";

import {
  createProductModel,
  getFeaturedProductsModel,
  getProductBySlugModel,
} from "../models/product.model.js";

import type { Product } from "../types/product.js";

// Create Product Service
export const createProductService = async (data: Product) => {
  // Check duplicate slug
  const existingProduct = await getProductBySlugModel(data.slug);

  if (existingProduct) {
    throw new Error("Product slug already exists");
  }

  // Validate category
  const categoryId = data.categoryId;

  // Validate store
  const storeId = data.storeId;

  if (!(categoryId instanceof ObjectId) || !(storeId instanceof ObjectId)) {
    throw new Error("Invalid category or store ID");
  }

  const product = {
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return await createProductModel(product);
};

// Get Featured Products Service
export const getFeaturedProductsService = async () => {
  return await getFeaturedProductsModel();
};