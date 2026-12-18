import type { GetAllProductsParams } from "../models/product.model.js";
import { ObjectId } from "mongodb";

import {
  createProductModel,
  getFeaturedProductsModel,
  getProductBySlugModel,
  getAllProductsModel,
} from "../models/product.model.js";

import type { Product } from "../types/product.js";

// Create Product
export const createProductService = async (data: Product) => {
  // Check duplicate slug
  const existingProduct = await getProductBySlugModel(data.slug);

  if (existingProduct) {
    throw new Error("Product slug already exists");
  }

  // Validate category and store IDs
  const categoryId = data.categoryId;
  const storeId = data.storeId;

  if (
    !(categoryId instanceof ObjectId) ||
    !(storeId instanceof ObjectId)
  ) {
    throw new Error("Invalid category or store ID");
  }

  // Prepare product data
  const product = {
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return await createProductModel(product);
};

// Get Featured Products
export const getFeaturedProductsService = async () => {
  return await getFeaturedProductsModel();
};

// Get All Products with Server-side Pagination
export const getAllProductsService = async (
  params: GetAllProductsParams
) => {
  const result = await getAllProductsModel(params);

  return {
    products: result.products,
    pagination: {
      total: result.total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.ceil(result.total / params.limit),
    },
  };
};

// Get Product Details By Slug
export const getProductBySlugService = async (slug: string) => {
  const product = await getProductBySlugModel(slug);

  if (!product) {
    throw new Error("Product not found");
  }

  return product;
};
