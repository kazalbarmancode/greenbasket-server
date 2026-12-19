
import type { Request, Response } from "express";
import { getActiveCategoriesService } from "../services/category.service.js";

// Get Active Categories
export const getActiveCategoriesController = async (
  _req: Request,
  res: Response
) => {
  try {
    const categories = await getActiveCategoriesService();

    res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: categories,
    });
  } catch (error) {
    console.error("Get Categories Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    });
  }
};
