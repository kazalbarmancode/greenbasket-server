
import type { RequestHandler } from "express";

import {
  getCustomerOrdersService,
  getCustomerOrderByIdService,
  countCustomerOrdersService,
  createOrderService,
  updateOrderStatusService,
  getAllOrdersService,
  getAllPaymentsService,
  updateManagerOrderStatusService,
  getManagerOrdersService,
  getManagerSalesService,
  verifyStripePaymentService,
} from "../services/order.service.js";

// Get Logged-in Customer's Orders
export const getMyOrders: RequestHandler = async (
  _req,
  res
) => {
  try {
    const customerId = res.locals.user.id;

    const orders = await getCustomerOrdersService(
      customerId
    );

    res.status(200).json({
      success: true,
      message: "Your orders fetched successfully",
      data: orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch orders",
    });
  }
};


export const getMyOrderById: RequestHandler = async (
  req,
  res
) => {
  try {
    const customerId = res.locals.user.id;
    const orderId = req.params.orderId;

    if (typeof orderId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
      return;
    }

    const order = await getCustomerOrderByIdService(
      orderId,
      customerId
    );

    res.status(200).json({
      success: true,
      message: "Order details fetched successfully",
      data: order,
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch order",
    });
  }
};


// Get Logged-in Customer's Order Count
export const getMyOrderCount: RequestHandler = async (
  _req,
  res
) => {
  try {
    const customerId = res.locals.user.id;

    const totalOrders =
      await countCustomerOrdersService(customerId);

    res.status(200).json({
      success: true,
      message: "Order count fetched successfully",
      data: {
        totalOrders,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch order count",
    });
  }
};

export const createOrder: RequestHandler = async (
  req,
  res
) => {
  try {
    const customerId = res.locals.user.id;

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await createOrderService(
      customerId,
      req.body
    );

    // COD response
    if (Array.isArray(result)) {
      res.status(201).json({
        success: true,
        message: "Order placed successfully!",
        data: result,
      });
      return;
    }

    // Stripe response
    res.status(201).json({
      success: true,
      message: "Stripe checkout session created successfully!",
      data: {
        paymentMethod: result.paymentMethod,
        checkoutUrl: result.checkoutUrl,
        sessionId: result.sessionId,
        orders: result.orders,
      },
    });
  } catch (error) {
    console.error("Create order error:", error);

    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to create order",
    });
  }
};
// Admin: Get All Orders
export const getAllOrders: RequestHandler = async (
  req,
  res
) => {
  try {
    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : undefined;

    const orders = await getAllOrdersService(status);

    res.status(200).json({
      success: true,
      message: "All orders fetched successfully",
      data: orders,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch orders",
    });
  }
};

// Admin: Update Order Status
export const updateOrderStatus: RequestHandler = async (
  req,
  res
) => {
  try {
    const orderId = req.params.orderId;
    const { orderStatus } = req.body;

    if (typeof orderId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
      return;
    }

    if (typeof orderStatus !== "string") {
      res.status(400).json({
        success: false,
        message: "Order status is required",
      });
      return;
    }

    await updateOrderStatusService(orderId, orderStatus);

    res.status(200).json({
      success: true,
      message: "Order status updated successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update order status",
    });
  }
};

// Admin: Get All Payments
export const getAllPayments: RequestHandler = async (
  req,
  res
) => {
  try {
    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : undefined;

    const method =
      typeof req.query.method === "string"
        ? req.query.method
        : undefined;

    const payments = await getAllPaymentsService(
      status,
      method
    );

    const totalAmount = payments.reduce(
      (total, payment) => total + payment.totalAmount,
      0
    );

    res.status(200).json({
      success: true,
      message: "Payments fetched successfully",
      data: {
        payments,
        summary: {
          totalPayments: payments.length,
          totalAmount,
          paidPayments: payments.filter(
            (p) => p.paymentStatus === "paid"
          ).length,
          pendingPayments: payments.filter(
            (p) => p.paymentStatus === "pending"
          ).length,
          failedPayments: payments.filter(
            (p) => p.paymentStatus === "failed"
          ).length,
          refundedPayments: payments.filter(
            (p) => p.paymentStatus === "refunded"
          ).length,
        },
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch payments",
    });
  }
};
// Store Manager: Get Own Store Orders
export const getManagerOrders: RequestHandler = async (
  _req,
  res
) => {
  try {
    const managerId = res.locals.user.id;

    const orders = await getManagerOrdersService(managerId);

    res.status(200).json({
      success: true,
      message: "Store orders fetched successfully",
      data: orders,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch store orders",
    });
  }
};

// Store Manager: Update Own Store Order Status
export const updateManagerOrderStatus: RequestHandler = async (
  req,
  res
) => {
  try {
    const managerId = res.locals.user.id;
    const orderId = req.params.orderId;
    const { orderStatus } = req.body;

    if (typeof orderId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
      return;
    }

    if (typeof orderStatus !== "string") {
      res.status(400).json({
        success: false,
        message: "Order status is required",
      });
      return;
    }

    await updateManagerOrderStatusService(
      managerId,
      orderId,
      orderStatus
    );

    res.status(200).json({
      success: true,
      message: "Order status updated successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to update order status",
    });
  }
};

export const getManagerSales: RequestHandler = async (
  _req,
  res
) => {
  try {
    const managerId = res.locals.user.id;

    const sales = await getManagerSalesService(managerId);

    res.status(200).json({
      success: true,
      message: "Store sales report fetched successfully",
      data: sales,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch sales report",
    });
  }
};
// Verify Stripe Payment
export const verifyStripePayment: RequestHandler = async (
  req,
  res
) => {
  try {
    const customerId = res.locals.user?.id;
    const { sessionId } = req.body;

    if (!customerId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    if (
      typeof sessionId !== "string" ||
      !sessionId.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Stripe session ID is required",
      });
      return;
    }

    const result = await verifyStripePaymentService(
      customerId,
      sessionId.trim()
    );

    res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    console.error("Verify Stripe payment error:", error);

    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Payment verification failed",
    });
  }
};