import { Router } from "express";

import {
  createProduct,
  getFeaturedProducts,
  getAllProducts,
  getProductBySlug,
} from "../controllers/product.controller.js";

import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

// Public Routes
router.get("/featured", getFeaturedProducts);
router.get("/", getAllProducts);

// Protected Route - Login Required
router.get("/slug/:slug", requireAuth, getProductBySlug);

// Create Product
router.post("/", createProduct);

export default router;