
import type { RequestHandler } from "express";

import {
  getMyCartService,
  addToCartService,
  removeFromCartService,
  getCartCountService,
} from "../services/cart.service.js";

// Get My Cart
export const getMyCart: RequestHandler = async (_req, res) => {
  try {
    const customerId = res.locals.user.id;

    const cart = await getMyCartService(customerId);

    res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      data: cart,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch cart",
    });
  }
};

// Add Product To Cart
export const addToCart: RequestHandler = async (req, res) => {
  try {
    const customerId = res.locals.user.id;
    const { productId, quantity } = req.body;

    const cart = await addToCartService(
      customerId,
      productId,
      quantity ?? 1
    );

    res.status(200).json({
      success: true,
      message: "Product added to cart successfully",
      data: cart,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to add product to cart",
    });
  }
};

// Remove Product From Cart
export const removeFromCart: RequestHandler = async (req, res) => {
  try {
    const customerId = res.locals.user.id;
    const productId = req.params.productId;

if (typeof productId !== "string") {
  res.status(400).json({
    success: false,
    message: "Invalid product ID",
  });
  return;
}

    await removeFromCartService(customerId, productId);

    res.status(200).json({
      success: true,
      message: "Product removed from cart successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to remove product",
    });
  }
};

// Get Cart Count
export const getMyCartCount: RequestHandler = async (_req, res) => {
  try {
    const customerId = res.locals.user.id;

    const totalItems = await getCartCountService(customerId);

    res.status(200).json({
      success: true,
      message: "Cart count fetched successfully",
      data: { totalItems },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch cart count",
    });
  }
};
