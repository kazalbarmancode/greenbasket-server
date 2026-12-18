
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import {
  createProductService,
  getFeaturedProductsService,
  getAllProductsService,
  getProductBySlugService,
} from "../services/product.service.js";

import type { Product } from "../types/product.js";

// Create Product
export const createProduct = async (req: Request, res: Response) => {
  try {
    const {
      name,
      slug,
      description,
      image,
      categoryId,
      storeId,
      price,
      discountPrice,
      unit,
      stock,
      isActive,
      isFeatured,
    } = req.body;

    if (
      !name ||
      !slug ||
      !description ||
      !image ||
      !categoryId ||
      !storeId ||
      price === undefined ||
      !unit ||
      stock === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    if (
      typeof categoryId !== "string" ||
      !ObjectId.isValid(categoryId) ||
      typeof storeId !== "string" ||
      !ObjectId.isValid(storeId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category or store ID",
      });
    }

    const productPrice = Number(price);
    const productStock = Number(stock);

    const productDiscount =
      discountPrice === undefined || discountPrice === null
        ? null
        : Number(discountPrice);

    if (
      !Number.isFinite(productPrice) ||
      productPrice < 0 ||
      !Number.isInteger(productStock) ||
      productStock < 0 ||
      (productDiscount !== null &&
        (!Number.isFinite(productDiscount) ||
          productDiscount < 0 ||
          productDiscount > productPrice))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price, discount price, or stock",
      });
    }

    const productData: Product = {
      name,
      slug,
      description,
      image,
      categoryId: new ObjectId(categoryId),
      storeId: new ObjectId(storeId),
      price: productPrice,
      discountPrice: productDiscount,
      unit,
      stock: productStock,
      isActive: isActive ?? true,
      isFeatured: isFeatured ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await createProductService(productData);

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong";

    return res.status(400).json({
      success: false,
      message,
    });
  }
};

// Get Featured Products
export const getFeaturedProducts = async (
  _req: Request,
  res: Response
) => {
  try {
    const products = await getFeaturedProductsService();

    return res.status(200).json({
      success: true,
      message: "Featured products fetched successfully",
      data: products,
    });
  } catch (error) {
    console.error("Featured Products Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
};

// Get All Products with Server-side Pagination
export const getAllProducts = async (
  req: Request,
  res: Response
) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 8)
    );

    const search =
      typeof req.query.search === "string"
        ? req.query.search
        : undefined;

    const category =
      typeof req.query.category === "string"
        ? req.query.category
        : undefined;

    const minPrice =
      req.query.minPrice !== undefined
        ? Number(req.query.minPrice)
        : undefined;

    const maxPrice =
      req.query.maxPrice !== undefined
        ? Number(req.query.maxPrice)
        : undefined;

    const inStockOnly = req.query.inStockOnly === "true";

    const sortBy =
      typeof req.query.sortBy === "string"
        ? req.query.sortBy
        : "newest";

    if (
      (minPrice !== undefined &&
        (!Number.isFinite(minPrice) || minPrice < 0)) ||
      (maxPrice !== undefined &&
        (!Number.isFinite(maxPrice) || maxPrice < 0)) ||
      (minPrice !== undefined &&
        maxPrice !== undefined &&
        minPrice > maxPrice)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price range",
      });
    }

    const result = await getAllProductsService({
      page,
      limit,
      search,
      category,
      minPrice,
      maxPrice,
      inStockOnly,
      sortBy,
    });

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: result.products,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get All Products Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
};

// Get Product Details By Slug
export const getProductBySlug = async (
  req: Request,
  res: Response
) => {
  try {
    const { slug } = req.params;

    if (!slug || typeof slug !== "string") {
      return res.status(400).json({
        success: false,
        message: "Product slug is required",
      });
    }

    const product = await getProductBySlugService(slug);

    return res.status(200).json({
      success: true,
      message: "Product details fetched successfully",
      data: product,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    if (message === "Product not found") {
      return res.status(404).json({
        success: false,
        message,
      });
    }

    console.error("Get Product Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch product details",
    });
  }
};
