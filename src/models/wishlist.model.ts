
import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

const COLLECTION = "wishlists";

export interface Wishlist {
  _id?: ObjectId;
  customerId: ObjectId;
  productIds: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

// Get customer wishlist
export const getWishlistModel = async (customerId: ObjectId) => {
  const db = getDB();

  return db.collection<Wishlist>(COLLECTION).findOne({
    customerId,
  });
};

// Add product to wishlist
export const addToWishlistModel = async (
  customerId: ObjectId,
  productId: ObjectId
) => {
  const db = getDB();

  await db.collection<Wishlist>(COLLECTION).updateOne(
    { customerId },
    {
      $addToSet: { productIds: productId },
      $set: { updatedAt: new Date() },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  );

  return getWishlistModel(customerId);
};

// Remove product from wishlist
export const removeFromWishlistModel = async (
  customerId: ObjectId,
  productId: ObjectId
) => {
  const db = getDB();

  return db.collection<Wishlist>(COLLECTION).updateOne(
    { customerId },
    {
      $pull: { productIds: productId },
      $set: { updatedAt: new Date() },
    }
  );
};
