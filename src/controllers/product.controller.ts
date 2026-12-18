import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import {
  createProductService,
  getFeaturedProductsService,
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

    // Required field validation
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

    // ObjectId validation
    if (
      !ObjectId.isValid(categoryId) ||
      !ObjectId.isValid(storeId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category or store ID",
      });
    }

    const productData: Product = {
      name,
      slug,
      description,
      image,
      categoryId: new ObjectId(categoryId),
      storeId: new ObjectId(storeId),
      price: Number(price),
      discountPrice:
        discountPrice === undefined || discountPrice === null
          ? null
          : Number(discountPrice),
      unit,
      stock: Number(stock),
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
      error instanceof Error ? error.message : "Something went wrong";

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
      message: "Failed to fetch featured products",
    });
  }
};