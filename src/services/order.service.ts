
import { ObjectId } from "mongodb";

import {
  getMongoSession,
} from "../config/database.js";

import {
  createOrderModel,
  getCustomerOrdersModel,
  getCustomerOrderByIdModel,
  countCustomerOrdersModel,
  type Order,
  type OrderItem,
} from "../models/order.model.js";

import {
  getCustomerCartModel,
  clearCustomerCartModel,
} from "../models/cart.model.js";

import {
  getProductsByIdsModel,
  updateProductStockModel,
} from "../models/product.model.js";

import {
  getStoreByIdModel,
} from "../models/store.model.js";

const DELIVERY_CHARGE = 60;

// Checkout Input
export interface CheckoutInput {
  paymentMethod: "cod";
  shippingAddress: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    postalCode?: string;
  };
}

// Generate Order Number
const generateOrderNumber = () => {
  return `GB-${Date.now()}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
};

// Create Customer Order (COD Checkout)
export const createOrderService = async (
  customerId: string,
  input: CheckoutInput
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  if (input.paymentMethod !== "cod") {
    throw new Error("Invalid payment method");
  }

  const { fullName, phone, address, city, postalCode } =
    input.shippingAddress;

  if (
    !fullName?.trim() ||
    !phone?.trim() ||
    !address?.trim() ||
    !city?.trim()
  ) {
    throw new Error("Please provide complete shipping information");
  }

  const customerObjectId = new ObjectId(customerId);
  const session = getMongoSession();

  let createdOrders: Order[] = [];

  try {
    await session.withTransaction(async () => {
      // Step 1: Get Customer Cart
      const cart = await getCustomerCartModel(
        customerObjectId,
        session
      );

      if (!cart || cart.items.length === 0) {
        throw new Error("Your cart is empty");
      }

      // Step 2: Validate Cart Quantities
      for (const item of cart.items) {
        if (
          !Number.isInteger(item.quantity) ||
          item.quantity <= 0
        ) {
          throw new Error("Invalid product quantity in cart");
        }
      }

      // Step 3: Get All Products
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

      // Step 4: Validate Products and Group By Store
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
            `Insufficient stock for ${product.name}`
          );
        }

        const regularPrice = product.price;

        const discountPrice =
          product.discountPrice !== undefined &&
          product.discountPrice !== null &&
          product.discountPrice >= 0 &&
          product.discountPrice < regularPrice
            ? product.discountPrice
            : regularPrice;

        const itemSubtotal =
          regularPrice * cartItem.quantity;

        const itemDiscount =
          (regularPrice - discountPrice) *
          cartItem.quantity;

        const item: OrderItem = {
          productId: product._id!,
          productName: product.name,
          productImage: product.image,
          quantity: cartItem.quantity,
          price: discountPrice,
          subtotal: discountPrice * cartItem.quantity,
        };

        const storeKey = product.storeId.toString();

        if (!storeGroups.has(storeKey)) {
          storeGroups.set(storeKey, {
            storeId: product.storeId,
            items: [],
            subtotal: 0,
            discount: 0,
          });
        }

        const group = storeGroups.get(storeKey)!;

        group.items.push(item);
        group.subtotal += itemSubtotal;
        group.discount += itemDiscount;
      }

      // Step 5: Validate Every Store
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
      }

      // Step 6: Create Separate Orders For Each Store
      const orders: Order[] = [];

      for (const group of storeGroups.values()) {
        const totalAmount =
          group.subtotal -
          group.discount +
          DELIVERY_CHARGE;

        const order: Order = {
          orderNumber: generateOrderNumber(),

          customerId: customerObjectId,
          storeId: group.storeId,

          items: group.items,

          subtotal: group.subtotal,
          discount: group.discount,
          deliveryCharge: DELIVERY_CHARGE,
          totalAmount,

          paymentMethod: "cod",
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

        await createOrderModel(order, session);

        orders.push(order);
      }

      // Step 7: Reduce Product Stock
      for (const cartItem of cart.items) {
        const result = await updateProductStockModel(
          cartItem.productId,
          cartItem.quantity,
          session
        );

        if (result.modifiedCount !== 1) {
          throw new Error(
            "Product stock changed. Please try checkout again."
          );
        }
      }

      // Step 8: Clear Cart After Successful Order Creation
      await clearCustomerCartModel(
        customerObjectId,
        session
      );

      createdOrders = orders;
    });

    if (createdOrders.length === 0) {
      throw new Error("Order creation failed");
    }

    return createdOrders;
  } finally {
    await session.endSession();
  }
};

// Get Customer Orders
export const getCustomerOrdersService = async (
  customerId: string
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  return getCustomerOrdersModel(
    new ObjectId(customerId)
  );
};

// Get Single Customer Order
export const getCustomerOrderByIdService = async (
  orderId: string,
  customerId: string
) => {
  if (!ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID");
  }

  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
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

  return countCustomerOrdersModel(
    new ObjectId(customerId)
  );
};
