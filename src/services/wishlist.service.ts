
import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

import {
  getWishlistModel,
  addToWishlistModel,
  removeFromWishlistModel,
} from "../models/wishlist.model.js";

// Get customer wishlist
export const getMyWishlistService = async (customerId: string) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  const customerObjectId = new ObjectId(customerId);
  const wishlist = await getWishlistModel(customerObjectId);

  if (!wishlist || wishlist.productIds.length === 0) {
    return {
      _id: wishlist?._id,
      items: [],
      totalItems: 0,
    };
  }

  const db = getDB();

  const products = await db
    .collection("products")
    .find({
      _id: { $in: wishlist.productIds },
      isActive: true,
    })
    .toArray();

  const items = products.map((product) => {
    const price = Number(product.price) || 0;

    const discountPrice =
      product.discountPrice != null
        ? Number(product.discountPrice)
        : price;

    return {
      productId: product._id,
      name: product.name,
      slug: product.slug,
      image: product.image,
      unit: product.unit,
      price,
      discountPrice,
      stock: product.stock,
      availability: product.stock > 0,
    };
  });

  return {
    _id: wishlist._id,
    items,
    totalItems: items.length,
  };
};

// Add product to wishlist
export const addToWishlistService = async (
  customerId: string,
  productId: string
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  const db = getDB();

  const product = await db.collection("products").findOne({
    _id: new ObjectId(productId),
    isActive: true,
  });

  if (!product) {
    throw new Error("Product not found or unavailable");
  }

  return addToWishlistModel(
    new ObjectId(customerId),
    new ObjectId(productId)
  );
};

// Remove product from wishlist
export const removeFromWishlistService = async (
  customerId: string,
  productId: string
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  return removeFromWishlistModel(
    new ObjectId(customerId),
    new ObjectId(productId)
  );
};
