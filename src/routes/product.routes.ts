
import { Router } from "express";

import {
  createProduct,
  getFeaturedProducts,
  getAllProducts,
} from "../controllers/product.controller.js";

const router = Router();

router.get("/featured", getFeaturedProducts);

router.get("/", getAllProducts);

router.post("/", createProduct);

export default router;
