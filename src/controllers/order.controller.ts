
import type { RequestHandler } from "express";

import {
  getCustomerOrdersService,
  getCustomerOrderByIdService,
  countCustomerOrdersService,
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

// Get Logged-in Customer's Single Order
export const getMyOrderById: RequestHandler = async (
  req,
  res
) => {
  try {
    const customerId = res.locals.user.id;
    const orderId= req.params.orderId;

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
