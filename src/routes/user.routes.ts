
import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

import {
  getAllUsers,
  updateMyProfile,
} from "../controllers/user.controller.js";

const router = Router();

// All authenticated users can view their own profile
router.get("/me", requireAuth, (_req, res) => {
  res.status(200).json({
    success: true,
    message: "User profile fetched successfully!",
    user: res.locals.user,
  });
});

// All authenticated users can update their own profile
router.patch("/me", requireAuth, updateMyProfile);

// Only Admin can view all users
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  getAllUsers
);

export default router;
