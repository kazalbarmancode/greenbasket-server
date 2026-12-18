import { Router } from "express";
import {
  createProduct,
  getFeaturedProducts,
} from "../controllers/product.controller.js";

const router = Router();

router.get("/featured", getFeaturedProducts);
router.post("/", createProduct);

export default router;