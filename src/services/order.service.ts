
import { ObjectId } from "mongodb";

import { getMongoSession } from "../config/database.js";
import { stripe } from "../config/stripe.js";

import {
  createOrderModel,
  getCustomerOrdersModel,
  getCustomerOrderByIdModel,
  countCustomerOrdersModel,
  updateOrderStripeSessionModel,
  getOrdersByIdsModel,
  failPendingOrdersByIdsModel,
  type Order,
  type OrderItem,
  type PaymentStatus,
  type PaymentMethod,
    type OrderStatus,

  updateOrderStatusModel,
  getAllOrdersModel,
  getAllPaymentsModel,
  getOrderByIdModel,
cancelOrderModel,
updateManagerOrderStatusModel,
getManagerOrdersModel,
getOrdersByStripeSessionModel,
updateOrderPaymentModel,
} from "../models/order.model.js";

import {
  getCustomerCartModel,
  clearCustomerCartModel,
  removeCartItemsByProductIdsModel,
} from "../models/cart.model.js";

import {
  getProductsByIdsModel,
  updateProductStockModel,
  restoreProductStockModel,
} from "../models/product.model.js";

import { getStoreByIdModel, getStoreByManagerModel } from "../models/store.model.js";

export interface CheckoutInput {
  paymentMethod: "cod" | "stripe";
  shippingAddress: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    postalCode?: string;
  };
}

const DELIVERY_CHARGE = 60;

const generateOrderNumber = () => {
  return `GB-${Date.now()}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
};

// Restore stock and cancel pending Stripe orders
const rollbackStripeOrders = async (orderIds: ObjectId[]) => {
  if (orderIds.length === 0) return;

  const session = getMongoSession();

  try {
    session.startTransaction();

    const pendingOrders = await getOrdersByIdsModel(
      orderIds,
      session
    );

    if (pendingOrders.length === 0) {
      await session.commitTransaction();
      return;
    }

    if (pendingOrders.length !== orderIds.length) {
      throw new Error(
        "Could not safely restore all pending orders"
      );
    }

    const result = await failPendingOrdersByIdsModel(
      orderIds,
      session
    );

    if (result.modifiedCount !== pendingOrders.length) {
      throw new Error("Could not cancel all pending orders");
    }

    for (const order of pendingOrders) {
      for (const item of order.items) {
        const stockResult = await restoreProductStockModel(
          item.productId,
          item.quantity,
          session
        );

        if (stockResult.modifiedCount !== 1) {
          throw new Error(
            `Could not restore stock for ${item.productName}`
          );
        }
      }
    }

    await session.commitTransaction();
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

// Create Order
export const createOrderService = async (
  customerId: string,
  input: CheckoutInput
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  if (
    input.paymentMethod !== "cod" &&
    input.paymentMethod !== "stripe"
  ) {
    throw new Error("Invalid payment method");
  }

  const customerObjectId = new ObjectId(customerId);

  const { fullName, phone, address, city, postalCode } =
    input.shippingAddress;

  if (
    !fullName?.trim() ||
    !phone?.trim() ||
    !address?.trim() ||
    !city?.trim()
  ) {
    throw new Error("Please provide a complete shipping address");
  }

  // Get customer's cart
  const initialCart = await getCustomerCartModel(customerObjectId);

  if (!initialCart || initialCart.items.length === 0) {
    throw new Error("Your cart is empty");
  }

  // Validate quantities
  for (const item of initialCart.items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Invalid product quantity in cart");
    }
  }

  // Find existing products
  const initialProductIds = initialCart.items.map(
    (item) => item.productId
  );

  const initialProducts = await getProductsByIdsModel(
    initialProductIds
  );

  const existingProductIds = new Set(
    initialProducts.map((product) => product._id!.toString())
  );

  const unavailableProductIds = initialCart.items
    .filter(
      (item) => !existingProductIds.has(item.productId.toString())
    )
    .map((item) => item.productId);

  // Remove unavailable products
  if (unavailableProductIds.length > 0) {
    await removeCartItemsByProductIdsModel(
      customerObjectId,
      unavailableProductIds
    );
  }

  const updatedCart = await getCustomerCartModel(customerObjectId);

  if (!updatedCart || updatedCart.items.length === 0) {
    throw new Error(
      "Your cart had unavailable products. Please add available products and try again."
    );
  }

  const session = getMongoSession();
  const orders: Order[] = [];

  try {
    session.startTransaction();

    const cart = await getCustomerCartModel(
      customerObjectId,
      session
    );

    if (!cart || cart.items.length === 0) {
      throw new Error("Your cart is empty");
    }

    const productIds = cart.items.map(
      (item) => item.productId
    );

    const products = await getProductsByIdsModel(
      productIds,
      session
    );

    if (products.length !== cart.items.length) {
      throw new Error(
        "Some products in your cart are no longer available"
      );
    }

    const productMap = new Map(
      products.map((product) => [
        product._id!.toString(),
        product,
      ])
    );

    // Group cart items by store
    const storeGroups = new Map<
      string,
      {
        storeId: ObjectId;
        items: OrderItem[];
        subtotal: number;
        discount: number;
      }
    >();

    for (const cartItem of cart.items) {
      const product = productMap.get(
        cartItem.productId.toString()
      );

      if (!product) {
        throw new Error("Product not found");
      }

      if (!product.isActive) {
        throw new Error(
          `${product.name} is currently unavailable`
        );
      }

      if (product.stock < cartItem.quantity) {
        throw new Error(
          `Insufficient stock for ${product.name}. Available stock: ${product.stock}`
        );
      }

      const originalPrice = product.price;

      const sellingPrice =
        product.discountPrice != null &&
        product.discountPrice > 0 &&
        product.discountPrice < product.price
          ? product.discountPrice
          : product.price;

      const itemSubtotal =
        originalPrice * cartItem.quantity;

      const itemDiscount =
        (originalPrice - sellingPrice) *
        cartItem.quantity;

      const orderItem: OrderItem = {
        productId: product._id!,
        productName: product.name,
        productImage: product.image,
        quantity: cartItem.quantity,
        price: sellingPrice,
        originalSubtotal: itemSubtotal,
        subtotal: itemSubtotal - itemDiscount,
        discount: itemDiscount,
      };

      const storeId = product.storeId;
      const storeKey = storeId.toString();

      if (!storeGroups.has(storeKey)) {
        storeGroups.set(storeKey, {
          storeId,
          items: [],
          subtotal: 0,
          discount: 0,
        });
      }

      const group = storeGroups.get(storeKey)!;

      group.items.push(orderItem);
      group.subtotal += itemSubtotal;
      group.discount += itemDiscount;
    }

    // Create separate order for each store
    for (const group of storeGroups.values()) {
      const store = await getStoreByIdModel(
        group.storeId,
        session
      );

      if (!store || !store.isActive) {
        throw new Error(
          "One of the stores in your cart is unavailable"
        );
      }

      const subtotal = group.subtotal;
      const discount = group.discount;
      const deliveryCharge = DELIVERY_CHARGE;

      const totalAmount =
        subtotal - discount + deliveryCharge;

      const order: Order = {
        orderNumber: generateOrderNumber(),
        customerId: customerObjectId,
        storeId: group.storeId,
        items: group.items,

        subtotal,
        discount,
        deliveryCharge,
        totalAmount,

        paymentMethod: input.paymentMethod,
        paymentStatus: "pending",
        orderStatus: "pending",

        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          ...(postalCode?.trim()
            ? { postalCode: postalCode.trim() }
            : {}),
        },

        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const createdOrder = await createOrderModel(
        order,
        session
      );

      orders.push(createdOrder);

      // Reduce product stock
      for (const item of group.items) {
        const stockResult = await updateProductStockModel(
          item.productId,
          item.quantity,
          session
        );

        if (stockResult.modifiedCount !== 1) {
          throw new Error(
            `Could not update stock for ${item.productName}`
          );
        }
      }
    }

    // Clear customer's cart
    await clearCustomerCartModel(
      customerObjectId,
      session
    );

    await session.commitTransaction();
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }

  // COD checkout
  if (input.paymentMethod === "cod") {
    return orders;
  }

  // Stripe checkout
  const orderIds = orders
    .map((order) => order._id)
    .filter((id): id is ObjectId => id instanceof ObjectId);

  if (orderIds.length !== orders.length) {
    throw new Error("Could not identify all created orders");
  }

  let stripeSessionId: string | undefined;

  try {
    const clientUrl = process.env.CLIENT_URL?.replace(/\/+$/, "");

    if (!clientUrl) {
      throw new Error("CLIENT_URL is not configured");
    }

    const lineItems = orders.flatMap((order) => {
      const productItems = order.items.map((item) => ({
        price_data: {
          currency: "bdt" as const,
          product_data: {
            name: item.productName,
          },
          unit_amount: Math.round(item.price * 100),
        },
        quantity: item.quantity,
      }));

      return [
        ...productItems,
        {
          price_data: {
            currency: "bdt" as const,
            product_data: {
              name: `Delivery Charge - ${order.orderNumber}`,
            },
            unit_amount: Math.round(
              order.deliveryCharge * 100
            ),
          },
          quantity: 1,
        },
      ];
    });

    const checkoutSession =
      await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: lineItems,

        // IMPORTANT: This is the actual My Orders route
        success_url:
          `${clientUrl}/dashboard/customer/my-orders` +
          "?payment=success&session_id={CHECKOUT_SESSION_ID}",

        cancel_url:
          `${clientUrl}/dashboard/customer/cart?payment=cancelled`,

        metadata: {
          customerId,
          orderIds: orderIds.map((id) => id.toString()).join(","),
        },
      });

    // Save session ID for rollback if something fails later
    stripeSessionId = checkoutSession.id;

    if (!checkoutSession.url) {
      throw new Error("Stripe checkout URL was not generated");
    }

    const updateResult = await updateOrderStripeSessionModel(
      orderIds,
      checkoutSession.id
    );

    if (updateResult.modifiedCount !== orderIds.length) {
      throw new Error(
        "Could not link Stripe session to all orders"
      );
    }

    return {
      paymentMethod: "stripe" as const,
      checkoutUrl: checkoutSession.url,
      sessionId: checkoutSession.id,
      orders,
    };
  } catch (error) {
    // Expire an unused Stripe session if one was created
    if (stripeSessionId) {
      try {
        await stripe.checkout.sessions.expire(stripeSessionId);
      } catch (expireError) {
        console.error(
          "Could not expire Stripe session:",
          expireError
        );
      }
    }

    // Restore stock and cancel pending Stripe orders
    try {
      await rollbackStripeOrders(orderIds);
    } catch (rollbackError) {
      console.error("Stripe order rollback failed:", rollbackError);

      throw new Error(
        "Stripe checkout failed and automatic order rollback also failed. Please contact support."
      );
    }

    throw error;
  }
};

// Get Customer Orders
export const getCustomerOrdersService = async (
  customerId: string
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  return getCustomerOrdersModel(new ObjectId(customerId));
};

// Get Single Customer Order
export const getCustomerOrderByIdService = async (
  orderId: string,
  customerId: string
) => {
  if (
    !ObjectId.isValid(orderId) ||
    !ObjectId.isValid(customerId)
  ) {
    throw new Error("Invalid order or customer ID");
  }

  const order = await getCustomerOrderByIdModel(
    new ObjectId(orderId),
    new ObjectId(customerId)
  );

  if (!order) {
    throw new Error("Order not found");
  }

  return order;
};

// Count Customer Orders
export const countCustomerOrdersService = async (
  customerId: string
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  return countCustomerOrdersModel(new ObjectId(customerId));
};
// Get All Orders (Admin)
export const getAllOrdersService = async (
  status?: string
) => {
  const validStatuses: Order["orderStatus"][] = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ];

  if (status && !validStatuses.includes(status as Order["orderStatus"])) {
    throw new Error("Invalid order status");
  }

  return getAllOrdersModel(
    status ? (status as Order["orderStatus"]) : undefined
  );
};
// Get Store Manager's Orders
export const getManagerOrdersService = async (
  managerId: string
) => {
  if (!managerId) {
    throw new Error("Manager ID is required");
  }

  const store = await getStoreByManagerModel(managerId);

  if (!store || !store._id) {
    throw new Error("No store is assigned to this manager");
  }

  if (!store.isActive) {
    throw new Error("Your store is currently inactive");
  }

  return getManagerOrdersModel(store._id);
};

// Update Store Manager's Order Status
export const updateManagerOrderStatusService = async (
  managerId: string,
  orderId: string,
  newStatus: string
) => {
  if (!managerId) {
    throw new Error("Manager ID is required");
  }

  if (!ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID");
  }

  const store = await getStoreByManagerModel(managerId);

  if (!store || !store._id) {
    throw new Error("No store is assigned to this manager");
  }

  if (!store.isActive) {
    throw new Error("Your store is currently inactive");
  }

  const orderObjectId = new ObjectId(orderId);

  // Find the order inside this manager's own store.
  const orders = await getManagerOrdersModel(store._id);

  const order = orders.find(
    (item) => item._id?.toString() === orderId
  );

  if (!order) {
    throw new Error("Order not found in your store");
  }

  // Allowed status transitions
  const transitions: Record<string, OrderStatus> = {
    pending: "confirmed",
    confirmed: "processing",
    processing: "shipped",
    shipped: "out_for_delivery",
    out_for_delivery: "delivered",
  };

  const expectedNextStatus = transitions[order.orderStatus];

  if (!expectedNextStatus || newStatus !== expectedNextStatus) {
    throw new Error(
      `Invalid status transition. Next allowed status: ${
        expectedNextStatus || "No further update allowed"
      }`
    );
  }

  // Update order status and COD payment status
  const result = await updateManagerOrderStatusModel(
    orderObjectId,
    store._id,
    order.orderStatus,
    expectedNextStatus
  );

  console.log("ORDER PAYMENT DEBUG:", {
    orderNumber: order.orderNumber,
    oldStatus: order.orderStatus,
    newStatus: expectedNextStatus,
    paymentMethod: order.paymentMethod,
    oldPaymentStatus: order.paymentStatus,
    matchedCount: result.matchedCount,
    modifiedCount: result.modifiedCount,
  });

  if (result.modifiedCount !== 1) {
    throw new Error(
      "Order status update failed. Please refresh and try again."
    );
  }

  return result;
};

export const updateOrderStatusService = async (
  orderId: string,
  status: string
) => {
  if (!ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID");
  }

  const allowedStatuses: OrderStatus[] = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ];

  if (!allowedStatuses.includes(status as OrderStatus)) {
    throw new Error("Invalid order status");
  }

  // এখানে বসবে
  if (status === "cancelled") {
    throw new Error(
      "Use the dedicated cancellation endpoint to cancel an order."
    );
  }

  const result = await updateOrderStatusModel(
    new ObjectId(orderId),
    status as OrderStatus
  );

  if (result.matchedCount === 0) {
    throw new Error("Order not found or Stripe payment is not completed");
  }

  return result;
};

 // Get All Payments (Admin)
export const getAllPaymentsService = async (
  status?: string,
  method?: string
) => {
  const validStatuses: PaymentStatus[] = [
    "pending",
    "paid",
    "failed",
    "refunded",
  ];

  const validMethods: PaymentMethod[] = [
    "cod",
    "stripe",
  ];

  if (
    status &&
    !validStatuses.includes(status as PaymentStatus)
  ) {
    throw new Error("Invalid payment status");
  }

  if (
    method &&
    !validMethods.includes(method as PaymentMethod)
  ) {
    throw new Error("Invalid payment method");
  }

  return getAllPaymentsModel(
    status ? (status as PaymentStatus) : undefined,
    method ? (method as PaymentMethod) : undefined
  );
};
// Cancel Order with Stripe Refund and Stock Restoration (Admin)
export const cancelOrderService = async (
  orderId: string,
  reason?: string
) => {
  if (!ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID");
  }

  const orderObjectId = new ObjectId(orderId);

  // Get order
  const order = await getOrderByIdModel(orderObjectId);

  if (!order) {
    throw new Error("Order not found");
  }

  if (order.orderStatus === "cancelled") {
    throw new Error("This order has already been cancelled");
  }

  if (order.orderStatus === "delivered") {
    throw new Error("Delivered orders cannot be cancelled");
  }

  let paymentStatus: PaymentStatus = order.paymentStatus;
  let refundId: string | undefined;
  let refundAmount: number | undefined;

  // Stripe Paid Order: Create a partial refund
  if (
    order.paymentMethod === "stripe" &&
    order.paymentStatus === "paid"
  ) {
    if (!order.paymentIntentId) {
      throw new Error(
        "Stripe Payment Intent ID is missing. Cannot process refund."
      );
    }

    refundAmount = Math.round(order.totalAmount * 100);

    if (refundAmount <= 0) {
      throw new Error("Invalid refund amount");
    }

    const refund = await stripe.refunds.create(
      {
        payment_intent: order.paymentIntentId,
        amount: refundAmount,
        reason: "requested_by_customer",
        metadata: {
          orderId: order._id!.toString(),
          orderNumber: order.orderNumber,
          cancellationReason:
            reason || "Cancelled by admin",
        },
      },
      {
        idempotencyKey: `greenbasket-order-refund-${order._id!.toString()}`,
      }
    );

    if (
      refund.status !== "succeeded" &&
      refund.status !== "pending"
    ) {
      throw new Error(
        `Stripe refund was not successful. Status: ${refund.status}`
      );
    }

    // Do not cancel the order until the refund is actually successful.
    if (refund.status !== "succeeded") {
      throw new Error(
        "Stripe refund is pending. Please verify the refund before cancelling this order."
      );
    }

    refundId = refund.id;
    paymentStatus = "refunded";
  } else if (
    order.paymentMethod === "cod" &&
    order.paymentStatus === "pending"
  ) {
    // COD: No refund required
    paymentStatus = "pending";
  } else {
    throw new Error(
      "This order cannot be cancelled with its current payment status."
    );
  }

  // Update order and restore stock in one MongoDB transaction
  const session = getMongoSession();

  try {
    session.startTransaction();

    const cancelResult = await cancelOrderModel(
      orderObjectId,
      {
        paymentStatus,
        ...(refundId ? { refundId } : {}),
        ...(refundAmount !== undefined
          ? { refundAmount: refundAmount / 100 }
          : {}),
        cancellationReason:
          reason?.trim() || "Cancelled by admin",
      },
      session
    );

    if (cancelResult.modifiedCount !== 1) {
      throw new Error(
        "Order cancellation failed. It may have already been cancelled."
      );
    }

    // Restore every product quantity
    for (const item of order.items) {
      const stockResult = await restoreProductStockModel(
        item.productId,
        item.quantity,
        session
      );

      if (stockResult.matchedCount !== 1) {
        throw new Error(
          `Could not restore stock for ${item.productName}`
        );
      }
    }

    await session.commitTransaction();

    return {
      success: true,
      message:
        paymentStatus === "refunded"
          ? "Order cancelled and Stripe refund completed successfully."
          : "COD order cancelled and stock restored successfully.",
      orderId: order._id!.toString(),
      orderNumber: order.orderNumber,
      orderStatus: "cancelled",
      paymentStatus,
      refundId: refundId || null,
      refundAmount: refundAmount
        ? refundAmount / 100
        : 0,
    };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const getManagerSalesService = async (
  managerId: string
) => {
  if (!managerId) {
    throw new Error("Manager ID is required");
  }

  const store = await getStoreByManagerModel(managerId);

  if (!store || !store._id) {
    throw new Error("No store is assigned to this manager");
  }

  if (!store.isActive) {
    throw new Error("Your store is currently inactive");
  }

  const orders = await getManagerOrdersModel(store._id);

  // Completed sales:
  // COD: delivered orders
  // Stripe: paid orders that are not cancelled
  const completedSales = orders.filter(
    (order) =>
      order.orderStatus === "delivered" &&
      (
        order.paymentMethod === "cod" ||
        order.paymentStatus === "paid"
      )
  );

  const totalRevenue = completedSales.reduce(
    (total, order) => total + order.totalAmount,
    0
  );

  const totalDiscount = completedSales.reduce(
    (total, order) => total + order.discount,
    0
  );

  const pendingOrders = orders.filter(
    (order) =>
      order.orderStatus === "pending"
  ).length;

  const processingOrders = orders.filter(
    (order) =>
      ["confirmed", "processing", "shipped", "out_for_delivery"]
        .includes(order.orderStatus)
  ).length;

  const deliveredOrders = completedSales.length;

  // Last 7 days sales
  const today = new Date();
  const dailySales = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));

    const dateKey = date.toISOString().slice(0, 10);

    const dayOrders = completedSales.filter(
      (order) =>
        order.createdAt.toISOString().slice(0, 10) === dateKey
    );

    return {
      date: dateKey,
      revenue: dayOrders.reduce(
        (total, order) => total + order.totalAmount,
        0
      ),
      orders: dayOrders.length,
    };
  });

  return {
    summary: {
      totalOrders: orders.length,
      totalRevenue,
      totalDiscount,
      pendingOrders,
      processingOrders,
      deliveredOrders,
    },
    dailySales,
    recentOrders: orders.slice(0, 5),
  };
};

// Verify Stripe Payment
export const verifyStripePaymentService = async (
  customerId: string,
  stripeSessionId: string
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  if (
    !stripeSessionId ||
    typeof stripeSessionId !== "string"
  ) {
    throw new Error("Invalid Stripe session ID");
  }

  // Retrieve session directly from Stripe
  const checkoutSession =
    await stripe.checkout.sessions.retrieve(stripeSessionId);

  if (checkoutSession.mode !== "payment") {
    throw new Error("Invalid Stripe checkout session");
  }

  // Verify customer ownership from Stripe metadata
  const metadata = checkoutSession.metadata;

  if (
    !metadata ||
    metadata.customerId !== customerId ||
    !metadata.orderIds
  ) {
    throw new Error("Payment session ownership verification failed");
  }

  const metadataOrderIds = metadata.orderIds
    .split(",")
    .filter(Boolean);

  if (
    metadataOrderIds.length === 0 ||
    metadataOrderIds.some((id) => !ObjectId.isValid(id)) ||
    new Set(metadataOrderIds).size !== metadataOrderIds.length
  ) {
    throw new Error("Invalid order information in Stripe session");
  }

  // Get orders linked to this Stripe session
  const orders = await getOrdersByStripeSessionModel(
    stripeSessionId
  );

  if (orders.length !== metadataOrderIds.length) {
    throw new Error("Stripe orders could not be verified");
  }

  const databaseOrderIds = orders
    .map((order) => order._id!.toString())
    .sort();

  const expectedOrderIds = [...metadataOrderIds].sort();

  if (
    databaseOrderIds.some(
      (id, index) => id !== expectedOrderIds[index]
    )
  ) {
    throw new Error("Stripe order information does not match");
  }

  // Verify every order belongs to the logged-in customer
  const ownsAllOrders = orders.every(
    (order) =>
      order.customerId.toString() === customerId &&
      order.stripeSessionId === stripeSessionId &&
      order.paymentMethod === "stripe"
  );

  if (!ownsAllOrders) {
    throw new Error("You are not authorized to verify this payment");
  }

  // Payment is not completed yet
  if (checkoutSession.payment_status !== "paid") {
    return {
      paymentStatus: "pending" as const,
      message: "Payment has not been completed yet",
    };
  }

  // Do not change failed or refunded orders back to paid
  if (
    orders.some(
      (order) =>
        order.paymentStatus === "failed" ||
        order.paymentStatus === "refunded"
    )
  ) {
    throw new Error("This payment cannot be marked as paid");
  }

  // Webhook may already have updated the orders.
  const alreadyPaid = orders.every(
    (order) => order.paymentStatus === "paid"
  );

  if (!alreadyPaid) {
    const paymentIntentId =
      typeof checkoutSession.payment_intent === "string"
        ? checkoutSession.payment_intent
        : checkoutSession.payment_intent?.id;

    // Update only pending orders.
    // If webhook runs simultaneously, this remains safe.
    await updateOrderPaymentModel(
      stripeSessionId,
      "paid",
      paymentIntentId
    );
  }

  // Confirm final database state
  const updatedOrders = await getOrdersByStripeSessionModel(
    stripeSessionId
  );

  const allPaid = updatedOrders.every(
    (order) =>
      order.customerId.toString() === customerId &&
      order.paymentStatus === "paid"
  );

  if (!allPaid) {
    throw new Error(
      "Payment was received but order confirmation is pending"
    );
  }

  return {
    paymentStatus: "paid" as const,
    message: "Payment verified successfully",
    orders: updatedOrders,
  };
};
