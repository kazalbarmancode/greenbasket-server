
import { ObjectId, type ClientSession } from "mongodb";
import { getDB } from "../config/database.js";

const COLLECTION = "carts";

export interface CartItem {
  productId: ObjectId;
  quantity: number;
  addedAt: Date;
}

export interface Cart {
  _id?: ObjectId;
  customerId: ObjectId;
  items: CartItem[];
  createdAt: Date;
  updatedAt: Date;
}

// Get Customer Cart
export const getCustomerCartModel = async (
  customerId: ObjectId,
  session?: ClientSession
) => {
  const db = getDB();

  return db.collection<Cart>(COLLECTION).findOne(
    { customerId },
    {
      ...(session ? { session } : {}),
    }
  );
};

// Create Customer Cart
export const createCustomerCartModel = async (
  customerId: ObjectId
) => {
  const db = getDB();

  const cart: Cart = {
    customerId,
    items: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await db
    .collection<Cart>(COLLECTION)
    .insertOne(cart);

  return {
    ...cart,
    _id: result.insertedId,
  };
};

// Add Product To Cart
export const addProductToCartModel = async (
  customerId: ObjectId,
  productId: ObjectId,
  quantity: number
) => {
  const db = getDB();

  const result = await db.collection<Cart>(COLLECTION).updateOne(
    {
      customerId,
      "items.productId": productId,
    },
    {
      $inc: {
        "items.$.quantity": quantity,
      },
      $set: {
        updatedAt: new Date(),
      },
    }
  );

  if (result.matchedCount === 0) {
    await db.collection<Cart>(COLLECTION).updateOne(
      { customerId },
      {
        $push: {
          items: {
            productId,
            quantity,
            addedAt: new Date(),
          },
        },
        $set: {
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );
  }

  return getCustomerCartModel(customerId);
};

export const removeProductFromCartModel = async (
  customerId: ObjectId,
  productId: ObjectId
) => {
  const db = getDB();

  const result = await db.collection<Cart>(COLLECTION).updateOne(
    {
      customerId,
      "items.productId": productId,
    },
    {
      $pull: {
        items: { productId },
      },
      $set: {
        updatedAt: new Date(),
      },
    }
  );

  if (result.matchedCount === 0) {
    throw new Error("Product not found in your cart");
  }

  if (result.modifiedCount === 0) {
    throw new Error("Product could not be removed from your cart");
  }

  return result;
};

// Count Cart Items
export const countCartItemsModel = async (
  customerId: ObjectId
) => {
  const cart = await getCustomerCartModel(customerId);

  return (
    cart?.items.reduce(
      (total, item) => total + item.quantity,
      0
    ) ?? 0
  );
};

// Update Product Quantity In Cart
export const updateCartItemQuantityModel = async (
  customerId: ObjectId,
  productId: ObjectId,
  quantity: number
) => {
  const db = getDB();

  return db.collection<Cart>(COLLECTION).updateOne(
    {
      customerId,
      "items.productId": productId,
    },
    {
      $set: {
        "items.$.quantity": quantity,
        updatedAt: new Date(),
      },
    }
  );
};

// Clear Customer Cart After Successful Checkout
export const clearCustomerCartModel = async (
  customerId: ObjectId,
  session?: ClientSession
) => {
  const db = getDB();

  return db.collection<Cart>(COLLECTION).updateOne(
    { customerId },
    {
      $set: {
        items: [],
        updatedAt: new Date(),
      },
    },
    {
      ...(session ? { session } : {}),
    }
  );
};
export const removeCartItemsByProductIdsModel = async (
  customerId: ObjectId,
  productIds: ObjectId[]
) => {
  if (productIds.length === 0) {
    return { modifiedCount: 0 };
  }

  const db = getDB();

  return db.collection(COLLECTION).updateOne(
    { customerId },
    {
      $pull: {
        items: {
          productId: {
            $in: productIds,
          },
        },
      },
      $set: {
        updatedAt: new Date(),
      },
    } as any
  );
};