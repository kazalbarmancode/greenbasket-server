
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
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

// Public Routes
router.get("/featured", getFeaturedProducts);
router.get("/", getAllProducts);

// Admin Routes
router.get(
  "/admin/all",
  requireAuth,
  requireRole("admin"),
  getAllProductsForAdmin
);

router.post("/", requireAuth, requireRole("admin"), createProduct);

router.patch("/:id", requireAuth, requireRole("admin"), updateProduct);

router.patch(
  "/:id/status",
  requireAuth,
  requireRole("admin"),
  updateProductStatus
);

router.patch(
  "/:id/featured",
  requireAuth,
  requireRole("admin"),
  updateProductFeatured
);

// Store Manager Routes
router.get(
  "/manager/my-store",
  requireAuth,
  requireRole("store_manager"),
  getManagerProducts
);

router.post(
  "/manager",
  requireAuth,
  requireRole("store_manager"),
  createManagerProduct
);

router.patch(
  "/manager/:id",
  requireAuth,
  requireRole("store_manager"),
  updateManagerProduct
);
router.patch(
  "/manager/:id/stock",
  requireAuth,
  requireRole("store_manager"),
  updateManagerProductStock,
);

router.patch(
  "/manager/:id/status",
  requireAuth,
  requireRole("store_manager"),
  updateManagerProductStatus,
);

// Product Details
router.get("/slug/:slug", requireAuth, getProductBySlug);

export default router;
