import { Router } from "express";

import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";

import {
  createOrder,
  getMyOrders,
  getMyOrderById,
  getMyOrderCount,
  getAllOrders,
  updateOrderStatus,
  getAllPayments,
  updateManagerOrderStatus,
  getManagerOrders,
} from "../controllers/order.controller.js";

const router = Router();

// All routes require authentication
router.use(requireAuth);

// Customer routes
router.post("/checkout", createOrder);
router.get("/my-orders", getMyOrders);
router.get("/my-orders/count", getMyOrderCount);
router.get("/my-orders/:orderId", getMyOrderById);

// Admin routes
router.get("/admin/all", requireAdmin, getAllOrders);
router.patch(
  "/admin/:orderId/status",
  requireAdmin,
  updateOrderStatus
);
// Store Manager routes
router.get(
  "/manager/my-orders",
  getManagerOrders
);

router.patch(
  "/manager/:orderId/status",
  updateManagerOrderStatus
);
// Admin Payment History
router.get(
  "/admin/payments",
  requireAdmin,
  getAllPayments
);
export default router;