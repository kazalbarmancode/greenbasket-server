
import { Router } from "express";

import {
  getActiveCategoriesController,
  getAllCategoriesController,
  createCategoryController,
  updateCategoryController,
  deactivateCategoryController,
  activateCategoryController,
} from "../controllers/category.controller.js";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

// Public: Get Active Categories
router.get("/", getActiveCategoriesController);

// Admin Only: Get All Categories
router.get(
  "/admin/all",
  requireAuth,
  requireRole("admin"),
  getAllCategoriesController
);

// Admin Only: Create Category
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  createCategoryController
);

// Admin Only: Update Category
router.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  updateCategoryController
);

// Admin Only: Deactivate Category
router.patch(
  "/:id/deactivate",
  requireAuth,
  requireRole("admin"),
  deactivateCategoryController
);

// Admin Only: Activate Category
router.patch(
  "/:id/activate",
  requireAuth,
  requireRole("admin"),
  activateCategoryController
);

export default router;
