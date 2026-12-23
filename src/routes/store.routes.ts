
import { Router } from "express";

import {
  getAllStoresController,
  getActiveStoresController,
  getStoreByIdController,
  getStoreByManagerController,
  createStoreController,
  updateStoreController,
  deactivateStoreController,
  activateStoreController,
  updateMyStoreController,
} from "../controllers/store.controller.js";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireJWT } from "../middlewares/jwt.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

// ========================================
// Public Routes
// ========================================

// Get all active stores
router.get("/", getActiveStoresController);

// Get store by ID
router.get("/:id", getStoreByIdController);

// ========================================
// Admin Routes
// ========================================

// Get all stores including inactive
router.get(
  "/admin/all",
  requireAuth,
  requireRole("admin"),
  getAllStoresController
);

// Create store
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  createStoreController
);

// Update store
router.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  updateStoreController
);

// Deactivate store
router.patch(
  "/:id/deactivate",
  requireAuth,
  requireRole("admin"),
  deactivateStoreController
);

// Activate store
router.patch(
  "/:id/activate",
  requireAuth,
  requireRole("admin"),
  activateStoreController
);

// ========================================
// Store Manager Routes
// JWT Authentication Required
// ========================================

// Get manager's own store
router.get(
  "/manager/my-store",
  requireJWT,
  requireRole("store_manager"),
  getStoreByManagerController
);

// Update manager's own store
router.patch(
  "/manager/my-store",
  requireJWT,
  requireRole("store_manager"),
  updateMyStoreController
);

export default router;
