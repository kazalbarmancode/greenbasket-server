
import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

import {
  getAllUsers,
  getMyProfile,
  updateMyProfile,
  updateUserRole,
  toggleUserBlock,
  deleteUser,
} from "../controllers/user.controller.js";

const router = Router();

// Logged-in user's profile
router.get("/me", requireAuth, getMyProfile);

// Update own profile
router.patch("/me", requireAuth, updateMyProfile);

// Admin only: Get all users
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  getAllUsers
);

// Admin only: Update user role
router.patch(
  "/:userId/role",
  requireAuth,
  requireRole("admin"),
  updateUserRole
);

// Admin only: Block or unblock user
router.patch(
  "/:userId/block",
  requireAuth,
  requireRole("admin"),
  toggleUserBlock
);
router.delete(
  "/:userId",
  requireAuth,
  requireRole("admin"),
  deleteUser
);
export default router;
