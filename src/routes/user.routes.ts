
import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

import {
  getAllUsers,
  getAvailableStoreManagers,
  getMyProfile,
  updateMyProfile,
  updateUserRole,
  toggleUserBlock,
  deleteUser,
} from "../controllers/user.controller.js";

const router = Router();

// ==========================================
// Logged-in User's Profile
// ==========================================

// Get my profile
router.get("/me", requireAuth, getMyProfile);

// Update my profile
router.patch("/me", requireAuth, updateMyProfile);

// ==========================================
// Admin Only Routes
// ==========================================

// Get available Store Managers
router.get(
  "/store-managers",
  requireAuth,
  requireRole("admin"),
  getAvailableStoreManagers
);

// Get all users
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  getAllUsers
);

// Update user role
router.patch(
  "/:userId/role",
  requireAuth,
  requireRole("admin"),
  updateUserRole
);

// Block or unblock user
router.patch(
  "/:userId/block",
  requireAuth,
  requireRole("admin"),
  toggleUserBlock
);

// Delete user
router.delete(
  "/:userId",
  requireAuth,
  requireRole("admin"),
  deleteUser
);

export default router;
