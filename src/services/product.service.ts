
import { ObjectId } from "mongodb";

import type { GetAllProductsParams } from "../models/product.model.js";

import {
  createProductModel,
  getFeaturedProductsModel,
  getProductBySlugModel,
  getAllProductsModel,
  getProductByIdModel,
  updateProductModel,
} from "../models/product.model.js";

import type { Product } from "../types/product.js";

// Create Product
export const createProductService = async (data: Product) => {
  const existingProduct = await getProductBySlugModel(data.slug);

  if (existingProduct) {
    throw new Error("Product slug already exists");
  }

  if (
    !(data.categoryId instanceof ObjectId) ||
    !(data.storeId instanceof ObjectId)
  ) {
    throw new Error("Invalid category or store ID");
  }

  const product: Product = {
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return createProductModel(product);
};

// Get Featured Products
export const getFeaturedProductsService = async () => {
  return getFeaturedProductsModel();
};

// Get All Products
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

// Update Product (Admin)
export const updateProductService = async (
  productId: string,
  input: Partial<Product>
) => {
  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const id = new ObjectId(productId);

  const existingProduct = await getProductByIdModel(id);

  if (!existingProduct) {
    throw new Error("Product not found");
  }

  if (input.slug && input.slug !== existingProduct.slug) {
    const duplicate = await getProductBySlugModel(input.slug);

    if (duplicate) {
      throw new Error("Product slug already exists");
    }
  }

  const updateData: Partial<Product> = {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.slug !== undefined && { slug: input.slug }),
    ...(input.description !== undefined && {
      description: input.description,
    }),
    ...(input.image !== undefined && { image: input.image }),
    ...(input.categoryId !== undefined && {
      categoryId: input.categoryId,
    }),
    ...(input.storeId !== undefined && {
      storeId: input.storeId,
    }),
    ...(input.price !== undefined && { price: input.price }),
    ...(input.discountPrice !== undefined && {
      discountPrice: input.discountPrice,
    }),
    ...(input.unit !== undefined && { unit: input.unit }),
    ...(input.stock !== undefined && { stock: input.stock }),
    ...(input.isActive !== undefined && {
      isActive: input.isActive,
    }),
    ...(input.isFeatured !== undefined && {
      isFeatured: input.isFeatured,
    }),
  };

  if (Object.keys(updateData).length === 0) {
    throw new Error("No product information provided for update");
  }

  return updateProductModel(id, updateData);
};

// Update Product Status (Active / Inactive)
export const updateProductStatusService = async (
  productId: string,
  isActive: boolean
) => {
  return updateProductService(productId, { isActive });
};

// Update Featured Status (Yes / No)
export const updateProductFeaturedService = async (
  productId: string,
  isFeatured: boolean
) => {
  return updateProductService(productId, { isFeatured });
};
