
import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";
import { stripe } from "../config/stripe.js";
import {
  createOrderModel,
} from "../models/order.model.js";
import {
  getCustomerCartModel,
  clearCustomerCartModel,
} from "../models/cart.model.js";

import {
  getCustomerOrdersModel,
  getCustomerOrderByIdModel,
  countCustomerOrdersModel,
} from "../models/order.model.js";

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
