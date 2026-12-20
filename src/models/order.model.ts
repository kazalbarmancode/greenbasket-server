
import { ObjectId, type ClientSession } from "mongodb";
import { getDB } from "../config/database.js";

const COLLECTION = "orders";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "cod" | "stripe";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded";

export interface OrderItem {
  productId: ObjectId;
  productName: string;
  productImage: string;
  quantity: number;
  price: number;
  subtotal: number;
}

export interface Order {
  _id?: ObjectId;
  orderNumber: string;

  customerId: ObjectId;
  storeId: ObjectId;

  items: OrderItem[];

  subtotal: number;
  discount: number;
  deliveryCharge: number;
  totalAmount: number;

  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;

  stripeSessionId?: string;
  paymentIntentId?: string;

  orderStatus: OrderStatus;

  shippingAddress: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    postalCode?: string;
  };

  createdAt: Date;
  updatedAt: Date;
}

// Create Order (supports MongoDB transaction)
export const createOrderModel = async (
  orderData: Order,
  session?: ClientSession
) => {
  const db = getDB();

  const result = await db
    .collection<Order>(COLLECTION)
    .insertOne(orderData, {
      ...(session ? { session } : {}),
    });

  return {
    ...orderData,
    _id: result.insertedId,
  };
};

// Get Customer Orders
export const getCustomerOrdersModel = async (
  customerId: ObjectId
) => {
  const db = getDB();

  return db
    .collection<Order>(COLLECTION)
    .find({ customerId })
    .sort({ createdAt: -1 })
    .toArray();
};

// Get Single Customer Order
export const getCustomerOrderByIdModel = async (
  orderId: ObjectId,
  customerId: ObjectId
) => {
  const db = getDB();

  return db.collection<Order>(COLLECTION).findOne({
    _id: orderId,
    customerId,
  });
};

// Count Customer Orders
export const countCustomerOrdersModel = async (
  customerId: ObjectId
) => {
  const db = getDB();

  return db
    .collection<Order>(COLLECTION)
    .countDocuments({ customerId });
};

// Update Stripe Session ID
export const updateOrderStripeSessionModel = async (
  orderId: ObjectId,
  stripeSessionId: string
) => {
  const db = getDB();

  return db.collection<Order>(COLLECTION).updateOne(
    { _id: orderId },
    {
      $set: {
        stripeSessionId,
        updatedAt: new Date(),
      },
    }
  );
};

// Update all Orders belonging to a Stripe Checkout Session
export const updateOrderPaymentModel = async (
  stripeSessionId: string,
  paymentStatus: PaymentStatus,
  paymentIntentId?: string
) => {
  const db = getDB();

  return db.collection<Order>(COLLECTION).updateMany(
    {
      stripeSessionId,
      paymentStatus: "pending",
    },
    {
      $set: {
        paymentStatus,
        ...(paymentIntentId ? { paymentIntentId } : {}),
        ...(paymentStatus === "paid"
          ? { orderStatus: "confirmed" as OrderStatus }
          : {}),
        ...(paymentStatus === "failed"
          ? { orderStatus: "cancelled" as OrderStatus }
          : {}),
        updatedAt: new Date(),
      },
    }
  );
};
