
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
  originalSubtotal: number;
  subtotal: number;
  discount: number;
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
  paidAt?: Date;

  refundId?: string;
  refundedAt?: Date;
  refundAmount?: number;

  cancelledAt?: Date;
  cancellationReason?: string;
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
  orderIds: ObjectId[],
  stripeSessionId: string
) => {
  const db = getDB();

  return db.collection<Order>(COLLECTION).updateMany(
    {
      _id: { $in: orderIds },
      paymentMethod: "stripe",
      paymentStatus: "pending",
    },
    {
      $set: {
        stripeSessionId,
        updatedAt: new Date(),
      },
    }
  );
};

// Get all Orders belonging to a Stripe Session
export const getOrdersByStripeSessionModel = async (
  stripeSessionId: string,
  session?: ClientSession
) => {
  const db = getDB();

  return db
    .collection<Order>(COLLECTION)
    .find(
      {
        stripeSessionId,
        paymentMethod: "stripe",
      },
      {
        ...(session ? { session } : {}),
      }
    )
    .toArray();
};

export const getPendingOrdersByStripeSessionModel = async (
  stripeSessionId: string,
  session?: ClientSession
) => {
  const db = getDB();

  return db.collection<Order>(COLLECTION)
    .find(
      {
        stripeSessionId,
        paymentMethod: "stripe",
        paymentStatus: "pending",
      },
      {
        ...(session ? { session } : {}),
      }
    )
    .toArray();
};


export const getOrdersByIdsModel = async (
  orderIds: ObjectId[],
  session?: ClientSession
) => {
  const db = getDB();

  return db.collection<Order>(COLLECTION)
    .find(
      {
        _id: { $in: orderIds },
        paymentMethod: "stripe",
        paymentStatus: "pending",
      },
      {
        ...(session ? { session } : {}),
      }
    )
    .toArray();
};

export const failPendingOrdersByIdsModel = async (
  orderIds: ObjectId[],
  session: ClientSession
) => {
  const db = getDB();

  return db.collection<Order>(COLLECTION).updateMany(
    {
      _id: { $in: orderIds },
      paymentMethod: "stripe",
      paymentStatus: "pending",
    },
    {
      $set: {
        paymentStatus: "failed",
        orderStatus: "cancelled",
        updatedAt: new Date(),
      },
    },
    { session }
  );
};

// Update Payment Status
export const updateOrderPaymentModel = async (
  stripeSessionId: string,
  paymentStatus: PaymentStatus,
  paymentIntentId?: string,
  session?: ClientSession
) => {
  const db = getDB();

  const update: {
    paymentStatus: PaymentStatus;
    paymentIntentId?: string;
    orderStatus?: OrderStatus;
    paidAt?: Date;
    updatedAt: Date;
  } = {
    paymentStatus,
    updatedAt: new Date(),
  };

  if (paymentIntentId) {
    update.paymentIntentId = paymentIntentId;
  }

  if (paymentStatus === "paid") {
    update.orderStatus = "confirmed";
    update.paidAt = new Date();
  }

  if (paymentStatus === "failed") {
    update.orderStatus = "cancelled";
  }

  return db.collection<Order>(COLLECTION).updateMany(
    {
      stripeSessionId,
      paymentMethod: "stripe",
      paymentStatus: "pending",
    },
    {
      $set: update,
    },
    {
      ...(session ? { session } : {}),
    }
  );
};

// Get All Orders (Admin)
export const getAllOrdersModel = async (
  status?: OrderStatus
) => {
  const db = getDB();

  const filter = status ? { orderStatus: status } : {};

  return db
    .collection<Order>(COLLECTION)
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();
};

// Update Order Status (Admin)
export const updateOrderStatusModel = async (
  orderId: ObjectId,
  orderStatus: OrderStatus
) => {
  const db = getDB();

  return db.collection<Order>(COLLECTION).updateOne(
    {
      _id: orderId,
      // Do not allow admin to override unpaid Stripe orders.
      $or: [
        { paymentMethod: "cod" },
        {
          paymentMethod: "stripe",
          paymentStatus: "paid",
        },
      ],
    },
    {
      $set: {
        orderStatus,
        updatedAt: new Date(),
      },
    }
  );
};

export const getAllPaymentsModel = async (
  status?: PaymentStatus,
  method?: PaymentMethod
) => {
  const db = getDB();

  const filter: {
    paymentStatus?: PaymentStatus;
    paymentMethod?: PaymentMethod;
  } = {};

  if (status) {
    filter.paymentStatus = status;
  }

  if (method) {
    filter.paymentMethod = method;
  }

  return db
    .collection<Order>(COLLECTION)
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();
};
// Get Single Order (Admin)
export const getOrderByIdModel = async (
  orderId: ObjectId
) => {
  const db = getDB();

  return db.collection<Order>(COLLECTION).findOne({
    _id: orderId,
  });
};

// Cancel Order and Update Payment (Admin)
export const cancelOrderModel = async (
  orderId: ObjectId,
  options: {
    paymentStatus: PaymentStatus;
    refundId?: string;
    refundAmount?: number;
    cancellationReason?: string;
  },
  session: ClientSession
) => {
  const db = getDB();

  const now = new Date();

  const update: Record<string, unknown> = {
    orderStatus: "cancelled",
    cancelledAt: now,
    cancellationReason:
      options.cancellationReason || "Cancelled by admin",
    updatedAt: now,
  };

  if (options.paymentStatus === "refunded") {
    update.paymentStatus = "refunded";
    update.refundId = options.refundId;
    update.refundAmount = options.refundAmount;
    update.refundedAt = now;
  }

  return db.collection<Order>(COLLECTION).updateOne(
    {
      _id: orderId,
      orderStatus: { $ne: "cancelled" },
      $or: [
        {
          paymentMethod: "cod",
          paymentStatus: "pending",
        },
        {
          paymentMethod: "stripe",
          paymentStatus: "paid",
        },
      ],
    },
    {
      $set: update,
    },
    { session }
  );
};
// Get Store Manager's Orders
export const getManagerOrdersModel = async (
  storeId: ObjectId
) => {
  const db = getDB();

  return db
    .collection<Order>(COLLECTION)
    .find({ storeId })
    .sort({ createdAt: -1 })
    .toArray();
};

// Update Order Status (Store Manager)
export const updateManagerOrderStatusModel = async (
  orderId: ObjectId,
  storeId: ObjectId,
  currentStatus: OrderStatus,
  newStatus: OrderStatus
) => {
  const db = getDB();

  const now = new Date();

  return db.collection<Order>(COLLECTION).updateOne(
    {
      _id: orderId,
      storeId,
      orderStatus: currentStatus,

      // Do not allow updates for unpaid Stripe orders.
      $or: [
        { paymentMethod: "cod" },
        {
          paymentMethod: "stripe",
          paymentStatus: "paid",
        },
      ],
    },
    {
      $set: {
        orderStatus: newStatus,
        ...(newStatus === "delivered"
          ? {
              paymentStatus: "paid" as PaymentStatus,
              paidAt: now,
            }
          : {}),
        updatedAt: now,
      },
    }
  );
};
