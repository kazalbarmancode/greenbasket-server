import { ObjectId } from "mongodb";

import {
  getCustomerCartModel,
  addProductToCartModel,
  removeProductFromCartModel,
  countCartItemsModel,
  updateCartItemQuantityModel,
} from "../models/cart.model.js";

import { getDB } from "../config/database.js";

export const getMyCartService = async (customerId: string) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  const customerObjectId = new ObjectId(customerId);
  const cart = await getCustomerCartModel(customerObjectId);

  if (!cart || cart.items.length === 0) {
    return {
      _id: cart?._id,
      items: [],
      totalItems: 0,
      subtotal: 0,
      totalDiscount: 0,
      totalAmount: 0,
    };
  }

  const db = getDB();
  const productIds = cart.items.map((item) => item.productId);

  const products = await db
    .collection("products")
    .find({
      _id: { $in: productIds },
    })
    .toArray();

  let subtotal = 0;
  let totalDiscount = 0;
  let totalAmount = 0;

  const items = cart.items
    .map((cartItem) => {
      const product = products.find(
        (item) =>
          item._id.toString() === cartItem.productId.toString()
      );

      if (!product) return null;

      const price = Number(product.price) || 0;

      const discountPrice =
        product.discountPrice != null &&
        Number(product.discountPrice) < price
          ? Number(product.discountPrice)
          : price;

      const quantity = cartItem.quantity;

      const itemSubtotal = price * quantity;
      const itemTotal = discountPrice * quantity;
      const itemDiscount = itemSubtotal - itemTotal;

      const isAvailable =
        product.isActive === true &&
        Number(product.stock) > 0;

      subtotal += itemSubtotal;
      totalDiscount += itemDiscount;
      totalAmount += itemTotal;

      return {
        productId: product._id.toString(),
        name: product.name,
        slug: product.slug,
        image: product.image,
        unit: product.unit,
        price,
        discountPrice,
        stock: Number(product.stock) || 0,
        quantity,
        itemSubtotal,
        itemDiscount,
        itemTotal,
        availability: isAvailable,
      };
    })
    .filter((item) => item !== null);

  return {
    _id: cart._id,
    items,
    totalItems: items.reduce(
      (total, item) => total + item.quantity,
      0
    ),
    subtotal,
    totalDiscount,
    totalAmount,
  };
};

// Add Product To Cart
export const addToCartService = async (
  customerId: string,
  productId: string,
  quantity: number,
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Quantity must be a positive integer");
  }

  const db = getDB();

  const product = await db.collection("products").findOne({
    _id: new ObjectId(productId),
    isActive: true,
  });

  if (!product) {
    throw new Error("Product not found or unavailable");
  }

  if (product.stock < quantity) {
    throw new Error("Insufficient product stock");
  }

  const customerObjectId = new ObjectId(customerId);
  const productObjectId = new ObjectId(productId);

  const existingCart = await getCustomerCartModel(customerObjectId);

  const existingItem = existingCart?.items.find(
    (item) => item.productId.toString() === productId,
  );

  const newQuantity = (existingItem?.quantity ?? 0) + quantity;

  if (newQuantity > product.stock) {
    throw new Error(`Only ${product.stock} items are available in stock`);
  }

  return addProductToCartModel(customerObjectId, productObjectId, quantity);
};
export const removeFromCartService = async (
  customerId: string,
  productId: string,
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  return removeProductFromCartModel(
    new ObjectId(customerId),
    new ObjectId(productId),
  );
};
// Get Cart Item Count
export const getCartCountService = async (customerId: string) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  return countCartItemsModel(new ObjectId(customerId));
};

export const updateCartItemQuantityService = async (
  customerId: string,
  productId: string,
  quantity: number,
) => {
  if (!ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  if (!ObjectId.isValid(productId)) {
    throw new Error("Invalid product ID");
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Quantity must be at least 1");
  }

  const db = getDB();

  const product = await db.collection("products").findOne({
    _id: new ObjectId(productId),
    isActive: true,
  });

  if (!product) {
    throw new Error("Product not found or unavailable");
  }

  if (quantity > product.stock) {
    throw new Error(`Only ${product.stock} items are available in stock`);
  }

  const result = await updateCartItemQuantityModel(
    new ObjectId(customerId),
    new ObjectId(productId),
    quantity,
  );

  if (result.matchedCount === 0) {
    throw new Error("Product not found in your cart");
  }

return getMyCartService(customerId);
};
