import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import {
  createProductService,
  getFeaturedProductsService,
  getAllProductsService,
  getProductBySlugService,
  updateProductService,
  updateProductStatusService,
  updateProductFeaturedService,
  updateManagerProductService,
  createManagerProductService,
  getManagerProductsService,
  updateManagerProductStatusService,
  updateManagerProductStockService,
} from "../services/product.service.js";

import type { Product } from "../types/product.js";
import { getStoreByManagerModel } from "../models/store.model.js";

// Create Product (Admin)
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

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      typeof slug !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim()) ||
      typeof description !== "string" ||
      description.trim().length < 5 ||
      typeof image !== "string" ||
      !image.trim() ||
      typeof unit !== "string" ||
      !unit.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product information",
      });
    }

    if (
      (isActive !== undefined && typeof isActive !== "boolean") ||
      (isFeatured !== undefined && typeof isFeatured !== "boolean")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product status",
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
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      image: image.trim(),
      categoryId: new ObjectId(categoryId),
      storeId: new ObjectId(storeId),
      price: productPrice,
      discountPrice: productDiscount,
      unit: unit.trim(),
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
      error instanceof Error ? error.message : "Something went wrong";

    return res.status(400).json({
      success: false,
      message,
    });
  }
};

// Get Featured Products
export const getFeaturedProducts = async (_req: Request, res: Response) => {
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

// Shared Product Listing Handler
const getProducts = async (
  req: Request,
  res: Response,
  includeInactive: boolean,
) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 8));

    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;

    const category =
      typeof req.query.category === "string" ? req.query.category : undefined;

    const minPrice =
      req.query.minPrice !== undefined ? Number(req.query.minPrice) : undefined;

    const maxPrice =
      req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : undefined;

    const inStockOnly = req.query.inStockOnly === "true";

    const sortBy =
      typeof req.query.sortBy === "string" ? req.query.sortBy : "newest";

    if (
      (minPrice !== undefined &&
        (!Number.isFinite(minPrice) || minPrice < 0)) ||
      (maxPrice !== undefined &&
        (!Number.isFinite(maxPrice) || maxPrice < 0)) ||
      (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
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
      includeInactive,
    });

    return res.status(200).json({
      success: true,
      message: "Products fetched successfully",
      data: result.products,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Get Products Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
};

// Public: Get Active Products Only
export const getAllProducts = async (req: Request, res: Response) => {
  return getProducts(req, res, false);
};

// Admin: Get All Products Including Inactive
export const getAllProductsForAdmin = async (req: Request, res: Response) => {
  return getProducts(req, res, true);
};

// Update Product Information (Admin)
export const updateProduct = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const body = req.body as Record<string, unknown>;
    const updateData: Partial<Product> = {};

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || body.name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Invalid product name",
        });
      }
      updateData.name = body.name.trim();
    }

    if (body.slug !== undefined) {
      if (
        typeof body.slug !== "string" ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product slug",
        });
      }
      updateData.slug = body.slug.trim();
    }

    if (body.description !== undefined) {
      if (
        typeof body.description !== "string" ||
        body.description.trim().length < 5
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product description",
        });
      }
      updateData.description = body.description.trim();
    }

    if (body.image !== undefined) {
      if (typeof body.image !== "string" || !body.image.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid product image",
        });
      }
      updateData.image = body.image.trim();
    }

    if (body.categoryId !== undefined) {
      if (
        typeof body.categoryId !== "string" ||
        !ObjectId.isValid(body.categoryId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID",
        });
      }
      updateData.categoryId = new ObjectId(body.categoryId);
    }

    if (body.storeId !== undefined) {
      if (typeof body.storeId !== "string" || !ObjectId.isValid(body.storeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid store ID",
        });
      }
      updateData.storeId = new ObjectId(body.storeId);
    }

    if (body.price !== undefined) {
      const price = Number(body.price);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid product price",
        });
      }
      updateData.price = price;
    }

    if (body.discountPrice !== undefined) {
      if (body.discountPrice === null) {
        updateData.discountPrice = null;
      } else {
        const discountPrice = Number(body.discountPrice);

        if (!Number.isFinite(discountPrice) || discountPrice < 0) {
          return res.status(400).json({
            success: false,
            message: "Invalid discount price",
          });
        }
        updateData.discountPrice = discountPrice;
      }
    }

    if (body.price !== undefined || body.discountPrice !== undefined) {
      // Existing price will be checked in the service if only discount changes.
      if (
        updateData.price !== undefined &&
        updateData.discountPrice !== undefined &&
        updateData.discountPrice !== null &&
        updateData.discountPrice > updateData.price
      ) {
        return res.status(400).json({
          success: false,
          message: "Discount price cannot exceed regular price",
        });
      }
    }

    if (body.unit !== undefined) {
      if (typeof body.unit !== "string" || !body.unit.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid product unit",
        });
      }
      updateData.unit = body.unit.trim();
    }

    if (body.stock !== undefined) {
      const stock = Number(body.stock);

      if (!Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid product stock",
        });
      }
      updateData.stock = stock;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false",
        });
      }
      updateData.isActive = body.isActive;
    }

    if (body.isFeatured !== undefined) {
      if (typeof body.isFeatured !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isFeatured must be true or false",
        });
      }
      updateData.isFeatured = body.isFeatured;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No product information provided",
      });
    }

    const result = await updateProductService(id, updateData);

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const status = message.toLowerCase().includes("not found") ? 404 : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// Activate / Deactivate Product (Admin)
export const updateProductStatus = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const { isActive } = req.body;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const result = await updateProductStatusService(id, isActive);

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Product activated successfully"
        : "Product deactivated successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    return res
      .status(message.toLowerCase().includes("not found") ? 404 : 400)
      .json({
        success: false,
        message,
      });
  }
};

// Enable / Disable Featured Product (Admin)
export const updateProductFeatured = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const { isFeatured } = req.body;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    if (typeof isFeatured !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isFeatured must be true or false",
      });
    }

    const result = await updateProductFeaturedService(id, isFeatured);

    return res.status(200).json({
      success: true,
      message: isFeatured
        ? "Product marked as featured"
        : "Product removed from featured",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    return res
      .status(message.toLowerCase().includes("not found") ? 404 : 400)
      .json({
        success: false,
        message,
      });
  }
};

// Get Product Details By Slug
export const getProductBySlug = async (req: Request, res: Response) => {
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

// Get Manager's Own Store Products
export const getManagerProducts = async (_req: Request, res: Response) => {
  try {
    const managerId = res.locals.user.id;
    const store = await getStoreByManagerModel(managerId);

    if (!store || !store._id) {
      return res.status(404).json({
        success: false,
        message: "You do not have an assigned store.",
      });
    }

    const products = await getManagerProductsService(store._id);

    return res.status(200).json({
      success: true,
      message: "Your store products fetched successfully",
      data: products,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    return res.status(500).json({
      success: false,
      message,
    });
  }
};

// Create Product By Store Manager
export const createManagerProduct = async (req: Request, res: Response) => {
  try {
    const managerId = res.locals.user.id;

    const {
      name,
      slug,
      description,
      image,
      categoryId,
      price,
      discountPrice,
      unit,
      stock,
    } = req.body;
    // Validate product name
    if (typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Product name must be at least 2 characters",
      });
    }

    // Validate slug
    if (
      typeof slug !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid product slug. Use lowercase letters, numbers and hyphens.",
      });
    }

    // Validate description
    if (typeof description !== "string" || description.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: "Product description must be at least 5 characters",
      });
    }

    // Validate image
    if (
      typeof image !== "string" ||
      !image.trim() ||
      !/^https?:\/\//i.test(image.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Please upload a valid product image",
      });
    }

    // Validate category
    if (typeof categoryId !== "string" || !ObjectId.isValid(categoryId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid category",
      });
    }

    // Validate unit
    if (typeof unit !== "string" || !unit.trim()) {
      return res.status(400).json({
        success: false,
        message: "Product unit is required",
      });
    }

    // Validate price
    if (price === undefined || price === null || price === "") {
      return res.status(400).json({
        success: false,
        message: "Product price is required",
      });
    }

    // Validate stock
    if (stock === undefined || stock === null || stock === "") {
      return res.status(400).json({
        success: false,
        message: "Product stock is required",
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
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      image: image.trim(),
      categoryId: new ObjectId(categoryId),
      storeId: new ObjectId(), // Replaced by manager's assigned store in service.
      price: productPrice,
      discountPrice: productDiscount,
      unit: unit.trim(),
      stock: productStock,
      isActive: true,
      isFeatured: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await createManagerProductService(managerId, productData);

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const status =
      message.includes("assigned store") || message.includes("inactive")
        ? 403
        : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// Update Product By Store Manager
export const updateManagerProduct = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const managerId = res.locals.user.id;
    const body = req.body as Record<string, unknown>;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request body",
      });
    }

    const restrictedFields = ["storeId", "isActive", "isFeatured"];

    if (restrictedFields.some((field) => field in body)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to change these fields.",
      });
    }

    const allowedFields = [
      "name",
      "slug",
      "description",
      "image",
      "categoryId",
      "price",
      "discountPrice",
      "unit",
      "stock",
    ];

    const unknownFields = Object.keys(body).filter(
      (field) => !allowedFields.includes(field),
    );

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Unsupported fields: ${unknownFields.join(", ")}`,
      });
    }

    const updateData: Partial<Product> = {};

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || body.name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Product name must be at least 2 characters",
        });
      }
      updateData.name = body.name.trim();
    }

    if (body.slug !== undefined) {
      if (
        typeof body.slug !== "string" ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product slug",
        });
      }
      updateData.slug = body.slug.trim();
    }

    if (body.description !== undefined) {
      if (
        typeof body.description !== "string" ||
        body.description.trim().length < 5
      ) {
        return res.status(400).json({
          success: false,
          message: "Product description must be at least 5 characters",
        });
      }
      updateData.description = body.description.trim();
    }

    if (body.image !== undefined) {
      if (typeof body.image !== "string" || !body.image.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid product image",
        });
      }
      updateData.image = body.image.trim();
    }

    if (body.categoryId !== undefined) {
      if (
        typeof body.categoryId !== "string" ||
        !ObjectId.isValid(body.categoryId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID",
        });
      }
      updateData.categoryId = new ObjectId(body.categoryId);
    }

    if (body.price !== undefined) {
      const price = Number(body.price);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid product price",
        });
      }
      updateData.price = price;
    }

    if (body.discountPrice !== undefined) {
      if (body.discountPrice === null) {
        updateData.discountPrice = null;
      } else {
        const discountPrice = Number(body.discountPrice);

        if (!Number.isFinite(discountPrice) || discountPrice < 0) {
          return res.status(400).json({
            success: false,
            message: "Invalid discount price",
          });
        }
        updateData.discountPrice = discountPrice;
      }
    }

    if (body.unit !== undefined) {
      if (typeof body.unit !== "string" || !body.unit.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid product unit",
        });
      }
      updateData.unit = body.unit.trim();
    }

    if (body.stock !== undefined) {
      const stock = Number(body.stock);

      if (!Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid product stock",
        });
      }
      updateData.stock = stock;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid product information provided",
      });
    }

    const result = await updateManagerProductService(managerId, id, updateData);

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const status = message.toLowerCase().includes("not found")
      ? 404
      : message.toLowerCase().includes("inactive") ||
          message.toLowerCase().includes("assigned store")
        ? 403
        : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};
// Update Product Stock By Store Manager
export const updateManagerProductStock = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = req.params.id;
    const managerId = res.locals.user.id;
    const { stock } = req.body;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const productStock = Number(stock);

    if (
      stock === undefined ||
      stock === null ||
      stock === "" ||
      !Number.isInteger(productStock) ||
      productStock < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a valid non-negative integer",
      });
    }

    const result = await updateManagerProductStockService(
      managerId,
      id,
      productStock,
    );

    return res.status(200).json({
      success: true,
      message: "Product stock updated successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const status = message.toLowerCase().includes("not found")
      ? 404
      : message.toLowerCase().includes("inactive") ||
          message.toLowerCase().includes("assigned store")
        ? 403
        : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// Activate / Deactivate Product By Store Manager
export const updateManagerProductStatus = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = req.params.id;
    const managerId = res.locals.user.id;
    const { isActive } = req.body;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const result = await updateManagerProductStatusService(
      managerId,
      id,
      isActive,
    );

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Product activated successfully"
        : "Product deactivated successfully",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong";

    const status = message.toLowerCase().includes("not found")
      ? 404
      : message.toLowerCase().includes("inactive") ||
          message.toLowerCase().includes("assigned store")
        ? 403
        : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};