
import { Router } from "express";

import { requireJWT } from "../middlewares/jwt.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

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
  getManagerSales,
  verifyStripePayment,
} from "../controllers/order.controller.js";

const router = Router();

// All order routes require JWT authentication
router.use(requireJWT);

// Customer routes
router.post(
  "/checkout",
  requireRole("customer"),
  createOrder
);
router.post(
  "/verify-payment",
  requireRole("customer"),
  verifyStripePayment
);
router.get(
  "/my-orders",
  requireRole("customer"),
  getMyOrders
);

router.get(
  "/my-orders/count",
  requireRole("customer"),
  getMyOrderCount
);

router.get(
  "/my-orders/:orderId",
  requireRole("customer"),
  getMyOrderById
);

// Admin routes
router.get(
  "/admin/all",
  requireAdmin,
  getAllOrders
);

router.patch(
  "/admin/:orderId/status",
  requireAdmin,
  updateOrderStatus
);

router.get(
  "/admin/payments",
  requireAdmin,
  getAllPayments
);

// Store Manager routes
router.get(
  "/manager/my-orders",
  requireRole("store_manager"),
  getManagerOrders
);

router.patch(
  "/manager/:orderId/status",
  requireRole("store_manager"),
  updateManagerOrderStatus
);

router.get(
  "/manager/sales",
  requireRole("store_manager"),
  getManagerSales
);

export default router;
