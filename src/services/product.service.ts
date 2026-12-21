
import { ObjectId } from "mongodb";

import type { GetAllProductsParams } from "../models/product.model.js";

import {
  createProductModel,
  getFeaturedProductsModel,
  getProductBySlugModel,
  getAllProductsModel,
  getProductByIdModel,
  updateProductModel,
  getProductByStoreModel,
  getProductsByStoreModel,
  updateManagerProductModel,
} from "../models/product.model.js";

import {
  getStoreByIdModel,
  getStoreByManagerModel,
} from "../models/store.model.js";

import type { Product } from "../types/product.js";

// Check whether store exists (active or inactive)
const validateStoreExists = async (storeId: ObjectId) => {
  const store = await getStoreByIdModel(storeId);

  if (!store) {
    throw new Error("Store not found.");
  }

  return store;
};

// Check whether manager's store exists and is active
const validateManagerStore = async (managerId: string) => {
  const store = await getStoreByManagerModel(managerId);

  if (!store || !store._id) {
    throw new Error("You do not have an assigned store.");
  }

  if (!store.isActive) {
    throw new Error(
      "Your store is inactive. Product management is disabled."
    );
  }

  return store;
};

// Create Product (Admin)
export const createProductService = async (data: Product) => {
  if (
    !(data.categoryId instanceof ObjectId) ||
    !(data.storeId instanceof ObjectId)
  ) {
    throw new Error("Invalid category or store ID");
  }

  // Admin can create products in active or inactive stores.
  await validateStoreExists(data.storeId);

  const existingProduct = await getProductBySlugModel(data.slug);

  if (existingProduct) {
    throw new Error("Product slug already exists");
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

  // Validate regular price and discount price
  const finalPrice = input.price ?? existingProduct.price;

  const finalDiscountPrice =
    input.discountPrice !== undefined
      ? input.discountPrice
      : existingProduct.discountPrice;

  if (
    finalDiscountPrice !== undefined &&
    finalDiscountPrice !== null &&
    finalDiscountPrice > finalPrice
  ) {
    throw new Error(
      "Discount price cannot exceed regular price"
    );
  }

  // Admin can edit products belonging to inactive stores.
  // If moving a product, destination store must exist.
  if (input.storeId !== undefined) {
    if (!(input.storeId instanceof ObjectId)) {
      throw new Error("Invalid store ID");
    }

    await validateStoreExists(input.storeId);
  }

  // Check duplicate slug
  if (input.slug && input.slug !== existingProduct.slug) {
    const duplicate = await getProductBySlugModel(input.slug);

    if (duplicate) {
      throw new Error("Product slug already exists");
    }
  }

  // Prepare allowed update fields
  const updateData: Partial<Product> = {};

  if (input.name !== undefined) updateData.name = input.name;
  if (input.slug !== undefined) updateData.slug = input.slug;
  if (input.description !== undefined) {
    updateData.description = input.description;
  }
  if (input.image !== undefined) updateData.image = input.image;
  if (input.categoryId !== undefined) {
    updateData.categoryId = input.categoryId;
  }
  if (input.storeId !== undefined) {
    updateData.storeId = input.storeId;
  }
  if (input.price !== undefined) updateData.price = input.price;
  if (input.discountPrice !== undefined) {
    updateData.discountPrice = input.discountPrice;
  }
  if (input.unit !== undefined) updateData.unit = input.unit;
  if (input.stock !== undefined) updateData.stock = input.stock;
  if (input.isActive !== undefined) {
    updateData.isActive = input.isActive;
  }
  if (input.isFeatured !== undefined) {
    updateData.isFeatured = input.isFeatured;
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error("No valid fields provided for update");
  }

  return updateProductModel(id, updateData);
};

// Update Product Status (Admin)
export const updateProductStatusService = async (
  productId: string,
  isActive: boolean
) => {
  return updateProductService(productId, { isActive });
};

// Update Featured Status (Admin)
export const updateProductFeaturedService = async (
  productId: string,
  isFeatured: boolean
) => {
  return updateProductService(productId, { isFeatured });
};

// Get Products By Store Manager
export const getManagerProductsService = async (
  storeId: ObjectId
) => {
  return getProductsByStoreModel(storeId, true);
};

// Get Product By ID For Store Manager
export const getManagerProductByIdService = async (
  productId: string,
  storeId: ObjectId
) => {
  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const product = await getProductByStoreModel(
    new ObjectId(productId),
    storeId
  );

  if (!product) {
    throw new Error("Product not found in your store.");
  }

  return product;
};

// Create Product By Store Manager
export const createManagerProductService = async (
  managerId: string,
  data: Product
) => {
  const store = await validateManagerStore(managerId);

  // Manager cannot choose another store.
  const productData: Product = {
    ...data,
    storeId: store._id!,
  };

  return createProductService(productData);
};

// Update Product By Store Manager
export const updateManagerProductService = async (
  managerId: string,
  productId: string,
  input: Partial<Product>
) => {
  const store = await validateManagerStore(managerId);

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  // Verify that this product belongs to the manager's own store.
  const product = await getProductByStoreModel(
    new ObjectId(productId),
    store._id!
  );

  if (!product) {
    throw new Error("Product not found in your store.");
  }

  // Prevent manager from moving products to another store.
  const { storeId: _storeId, ...safeInput } = input;

  return updateProductService(productId, safeInput);
};
// Update Stock By Store Manager
export const updateManagerProductStockService = async (
  managerId: string,
  productId: string,
  stock: number,
) => {
  const store = await validateManagerStore(managerId);

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const result = await updateManagerProductModel(
    new ObjectId(productId),
    store._id!,
    { stock },
  );

  if (!result) {
    throw new Error("Product not found in your store.");
  }

  return result;
};

// Activate / Deactivate Product By Store Manager
export const updateManagerProductStatusService = async (
  managerId: string,
  productId: string,
  isActive: boolean,
) => {
  const store = await validateManagerStore(managerId);

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const result = await updateManagerProductModel(
    new ObjectId(productId),
    store._id!,
    { isActive },
  );

  if (!result) {
    throw new Error("Product not found in your store.");
  }

  return result;
};