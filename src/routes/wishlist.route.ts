
import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";

import {
  getMyWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../controllers/wishlist.controller.js";

const router = Router();

// All wishlist routes require login
router.use(requireAuth);

// Get wishlist
router.get("/", getMyWishlist);

// Add product
router.post("/add", addToWishlist);

// Remove product
router.delete("/remove/:productId", removeFromWishlist);

export default router;
