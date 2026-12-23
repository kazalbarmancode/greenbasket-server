
import { Router } from "express";

import {
  createProduct,
  getFeaturedProducts,
  getAllProducts,
  getAllProductsForAdmin,
  getProductBySlug,
  updateProduct,
  updateProductStatus,
  updateProductFeatured,
  getManagerProducts,
  createManagerProduct,
  updateManagerProduct,
  updateManagerProductStock,
  updateManagerProductStatus,
} from "../controllers/product.controller.js";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireJWT } from "../middlewares/jwt.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

// ========================================
// Public Routes
// ========================================

// Get featured products
router.get("/featured", getFeaturedProducts);

// Get all active products
router.get("/", getAllProducts);

// ========================================
// Admin Routes
// ========================================

// Get all products including inactive
router.get(
  "/admin/all",
  requireAuth,
  requireRole("admin"),
  getAllProductsForAdmin
);

// Create product
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  createProduct
);

// Update product information
router.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  updateProduct
);

// Activate / Deactivate product
router.patch(
  "/:id/status",
  requireAuth,
  requireRole("admin"),
  updateProductStatus
);

// Enable / Disable featured product
router.patch(
  "/:id/featured",
  requireAuth,
  requireRole("admin"),
  updateProductFeatured
);

// ========================================
// Store Manager Routes
// JWT Authentication Required
// ========================================

// Get manager's own store products
router.get(
  "/manager/my-store",
  requireJWT,
  requireRole("store_manager"),
  getManagerProducts
);

// Create product in manager's own store
router.post(
  "/manager",
  requireJWT,
  requireRole("store_manager"),
  createManagerProduct
);

// Update manager's own product
router.patch(
  "/manager/:id",
  requireJWT,
  requireRole("store_manager"),
  updateManagerProduct
);

// Update product stock
router.patch(
  "/manager/:id/stock",
  requireJWT,
  requireRole("store_manager"),
  updateManagerProductStock
);

// Activate / Deactivate manager's own product
router.patch(
  "/manager/:id/status",
  requireJWT,
  requireRole("store_manager"),
  updateManagerProductStatus
);

// ========================================
// Product Details
// ========================================

// Get product details by slug
router.get(
  "/slug/:slug",
  requireAuth,
  getProductBySlug
);

export default router;
