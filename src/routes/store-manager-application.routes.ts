
import { Router } from "express";

import { requireJWT } from "../middlewares/jwt.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

import {
  applyForStoreManager,
  getMyStoreManagerApplications,
  getAllStoreManagerApplications,
  getStoreManagerApplicationDetails,
  reviewStoreManagerApplication,
} from "../controllers/store-manager-application.controller.js";

const router = Router();

// All application routes require a valid JWT
router.use(requireJWT);

// Customer routes
router.post(
  "/",
  requireRole("customer"),
  applyForStoreManager
);

router.get(
  "/my",
  requireRole("customer"),
  getMyStoreManagerApplications
);

// Admin routes
router.get(
  "/admin/all",
  requireRole("admin"),
  getAllStoreManagerApplications
);

router.get(
  "/admin/:applicationId",
  requireRole("admin"),
  getStoreManagerApplicationDetails
);

router.patch(
  "/admin/:applicationId/review",
  requireRole("admin"),
  reviewStoreManagerApplication
);

export default router;
