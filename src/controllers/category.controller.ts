
import type { Request, Response } from "express";

import {
  getAllCategoriesService,
  getActiveCategoriesService,
  createCategoryService,
  updateCategoryService,
  deactivateCategoryService,
  activateCategoryService,
} from "../services/category.service.js";

import {
  createCategorySchema,
  type UpdateCategoryInput,
} from "../validators/category.validation.js";

// Get Active Categories (Public)
export const getActiveCategoriesController = async (
  _req: Request,
  res: Response
) => {
  try {
    const categories = await getActiveCategoriesService();

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: categories,
    });
  } catch (error) {
    console.error("Get Active Categories Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    });
  }
};

// Get All Categories (Admin)
export const getAllCategoriesController = async (
  _req: Request,
  res: Response
) => {
  try {
    const categories = await getAllCategoriesService();

    return res.status(200).json({
      success: true,
      message: "All categories fetched successfully",
      data: categories,
    });
  } catch (error) {
    console.error("Get All Categories Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    });
  }
};

// Create Category (Admin)
export const createCategoryController = async (
  req: Request,
  res: Response
) => {
  try {
    const validation = createCategorySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid category data",
        errors: validation.error.issues,
      });
    }

    const category = await createCategoryService(validation.data);

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    console.error("Create Category Error:", error);

    const message =
      error instanceof Error ? error.message : "Failed to create category";

    if (message.includes("already exists")) {
      return res.status(409).json({
        success: false,
        message,
      });
    }

    if (
      message.includes("Parent category") ||
      message.includes("Invalid parent")
    ) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    return res.status(500).json({
      success: false,
      message,
    });
  }
};

// Update Category (Admin)
export const updateCategoryController = async (
  req: Request,
  res: Response
) => {
  try {
    const validation = createCategorySchema.partial().safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid category data",
        errors: validation.error.issues,
      });
    }

    if (Object.keys(validation.data).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update.",
      });
    }

    const updateData: UpdateCategoryInput = validation.data;

    const category = await updateCategoryService(
      req.params.id as string,
      updateData
    );

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Update Category Error:", error);

    const message =
      error instanceof Error ? error.message : "Failed to update category";

    if (message.includes("already exists")) {
      return res.status(409).json({
        success: false,
        message,
      });
    }

    return res.status(400).json({
      success: false,
      message,
    });
  }
};

// Deactivate Category (Admin)
export const deactivateCategoryController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await deactivateCategoryService(
      req.params.id as string
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Deactivate Category Error:", error);

    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to deactivate category",
    });
  }
};

// Activate Category (Admin)
export const activateCategoryController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await activateCategoryService(
      req.params.id as string
    );

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    console.error("Activate Category Error:", error);

    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to activate category",
    });
  }
};
