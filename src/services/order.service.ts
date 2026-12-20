
import { ObjectId } from "mongodb";

import { getMongoSession } from "../config/database.js";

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
  removeCartItemsByProductIdsModel,
} from "../models/cart.model.js";

import {
  getProductsByIdsModel,
  updateProductStockModel,
} from "../models/product.model.js";

import { getStoreByIdModel } from "../models/store.model.js";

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

const DELIVERY_CHARGE = 60;

// Generate Order Number
const generateOrderNumber = () => {
  return `GB-${Date.now()}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
};

// Create Order
export const createOrderService = async (
  customerId: string,
  input: CheckoutInput
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  const customerObjectId = new ObjectId(customerId);

  // Validate payment method
  if (input.paymentMethod !== "cod") {
    throw new Error("Currently only Cash on Delivery is available");
  }

  // Validate shipping address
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

  // Find deleted products
  const existingProductIds = new Set(
    initialProducts.map((product) => product._id!.toString())
  );

  const unavailableProductIds = initialCart.items
    .filter(
      (item) => !existingProductIds.has(item.productId.toString())
    )
    .map((item) => item.productId);

  // Remove unavailable products from cart
  if (unavailableProductIds.length > 0) {
    await removeCartItemsByProductIdsModel(
      customerObjectId,
      unavailableProductIds
    );
  }

  // Reload cart after cleanup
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

    // Get cart inside transaction
    const cart = await getCustomerCartModel(
      customerObjectId,
      session
    );

    if (!cart || cart.items.length === 0) {
      throw new Error("Your cart is empty");
    }

    // Get products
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

    // Map products by ID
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
        price: originalPrice,
        subtotal: itemSubtotal,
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

      // Save order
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

    // Commit transaction
    await session.commitTransaction();

    return orders;
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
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

  return countCustomerOrdersModel(
    new ObjectId(customerId)
  );
};
