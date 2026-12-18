
import { Router } from "express";

import {
  createProduct,
  getFeaturedProducts,
  getAllProducts,
  getProductBySlug,
} from "../controllers/product.controller.js";

const router = Router();

router.get("/featured", getFeaturedProducts);
router.get("/slug/:slug", getProductBySlug);
router.get("/", getAllProducts);

router.post("/", createProduct);

export default router;
