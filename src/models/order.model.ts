
import { ObjectId } from "mongodb";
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

export type PaymentMethod = "cod" | "sslcommerz";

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

// Create Order
export const createOrderModel = async (
  orderData: Order
) => {
  const db = getDB();

  const result = await db
    .collection<Order>(COLLECTION)
    .insertOne(orderData);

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
