
import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";

import {
  createOrder,
  getMyOrders,
  getMyOrderById,
  getMyOrderCount,
} from "../controllers/order.controller.js";

const router = Router();

// All routes require authentication
router.use(requireAuth);

// POST /api/orders/checkout
router.post("/checkout", createOrder);

// GET /api/orders/my-orders
router.get("/my-orders", getMyOrders);

// GET /api/orders/my-orders/count
router.get("/my-orders/count", getMyOrderCount);

// GET /api/orders/my-orders/:orderId
router.get("/my-orders/:orderId", getMyOrderById);

export default router;
