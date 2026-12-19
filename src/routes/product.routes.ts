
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
} from "../controllers/product.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

router.get("/featured", getFeaturedProducts);
router.get("/", getAllProducts);

router.get("/slug/:slug", requireAuth, getProductBySlug);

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

export default router;
