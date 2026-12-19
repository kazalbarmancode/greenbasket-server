
import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";

import {
  getMyCart,
  addToCart,
  removeFromCart,
  getMyCartCount,
  updateCartItemQuantity,
} from "../controllers/cart.controller.js";

const router = Router();

// All Cart Routes Require Login
router.use(requireAuth);

// Get Customer Cart
router.get("/", getMyCart);

// Get Cart Count
router.get("/count", getMyCartCount);

// Add Product To Cart
router.post("/add", addToCart);

// Remove Product From Cart
router.delete("/remove/:productId", removeFromCart);
router.patch("/update/:productId", updateCartItemQuantity);

export default router;
