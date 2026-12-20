
import type { RequestHandler } from "express";

import {
  getMyWishlistService,
  addToWishlistService,
  removeFromWishlistService,
} from "../services/wishlist.service.js";

// Get my wishlist
export const getMyWishlist: RequestHandler = async (_req, res) => {
  try {
    const customerId = res.locals.user.id;

    const wishlist = await getMyWishlistService(customerId);

    res.status(200).json({
      success: true,
      message: "Wishlist fetched successfully",
      data: wishlist,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch wishlist",
    });
  }
};

// Add product to wishlist
export const addToWishlist: RequestHandler = async (req, res) => {
  try {
    const customerId = res.locals.user.id;
    const { productId } = req.body;

    if (typeof productId !== "string") {
      res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
      return;
    }

    await addToWishlistService(customerId, productId);

    const wishlist = await getMyWishlistService(customerId);

    res.status(200).json({
      success: true,
      message: "Product added to wishlist successfully",
      data: wishlist,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to add product to wishlist",
    });
  }
};

// Remove product from wishlist
export const removeFromWishlist: RequestHandler = async (req, res) => {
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

    await removeFromWishlistService(customerId, productId);

    res.status(200).json({
      success: true,
      message: "Product removed from wishlist successfully",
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
