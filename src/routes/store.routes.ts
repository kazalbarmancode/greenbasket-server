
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
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

// Public: Get active stores
router.get("/", getActiveStoresController);

// Admin: Get all stores
router.get(
  "/admin/all",
  requireAuth,
  requireRole("admin"),
  getAllStoresController
);

// Store Manager: Get own store
router.get(
  "/manager/my-store",
  requireAuth,
  requireRole("store_manager"),
  getStoreByManagerController
);

// Admin: Create store
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  createStoreController
);

// Admin: Update store
router.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  updateStoreController
);

// Admin: Deactivate store
router.patch(
  "/:id/deactivate",
  requireAuth,
  requireRole("admin"),
  deactivateStoreController
);
router.patch(
  "/:id/activate",
  requireAuth,
  requireRole("admin"),
  activateStoreController
);
// Store Manager: Get own store
router.get(
  "/manager/my-store",
  requireAuth,
  requireRole("store_manager"),
  getStoreByManagerController
);

// Store Manager: Update own store
router.patch(
  "/manager/my-store",
  requireAuth,
  requireRole("store_manager"),
  updateMyStoreController
);
// Get store by ID
router.get("/:id", getStoreByIdController);

export default router;
