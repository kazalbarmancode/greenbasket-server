
import type { RequestHandler } from "express";
import type Stripe from "stripe";

import { stripe } from "../config/stripe.js";
import { getMongoSession } from "../config/database.js";

import {
  updateOrderPaymentModel,
  getPendingOrdersByStripeSessionModel,
} from "../models/order.model.js";

import { restoreProductStockModel } from "../models/product.model.js";

// Restore stock and mark Stripe orders as failed
const handleFailedPayment = async (
  stripeSessionId: string
) => {
  const session = getMongoSession();

  try {
    session.startTransaction();

    // Find only pending orders for this Stripe session
    const orders = await getPendingOrdersByStripeSessionModel(
      stripeSessionId,
      session
    );

    // Already processed: do not restore stock again
    if (orders.length === 0) {
      await session.commitTransaction();
      return;
    }

    // Mark orders as failed first
    const result = await updateOrderPaymentModel(
      stripeSessionId,
      "failed",
      undefined,
      session
    );

    if (result.modifiedCount !== orders.length) {
      throw new Error("Could not update all failed orders");
    }

    // Restore product stock
    for (const order of orders) {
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

// Stripe Webhook Controller
export const stripeWebhook: RequestHandler = async (
  req,
  res
) => {
  const signature = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    res.status(400).send("Missing Stripe webhook signature or secret");
    return;
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      webhookSecret
    );
  } catch (error) {
    console.error("Stripe signature verification failed:", error);

    res.status(400).send("Invalid Stripe webhook signature");
    return;
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const checkoutSession = event.data.object as Stripe.Checkout.Session;

        // Only mark paid when Stripe confirms payment
        if (checkoutSession.payment_status === "paid") {
          const paymentIntentId =
            typeof checkoutSession.payment_intent === "string"
              ? checkoutSession.payment_intent
              : checkoutSession.payment_intent?.id;

          await updateOrderPaymentModel(
            checkoutSession.id,
            "paid",
            paymentIntentId
          );
        }

        break;
      }

      case "checkout.session.async_payment_succeeded": {
        const checkoutSession = event.data.object as Stripe.Checkout.Session;

        const paymentIntentId =
          typeof checkoutSession.payment_intent === "string"
            ? checkoutSession.payment_intent
            : checkoutSession.payment_intent?.id;

        await updateOrderPaymentModel(
          checkoutSession.id,
          "paid",
          paymentIntentId
        );

        break;
      }

      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const checkoutSession = event.data.object as Stripe.Checkout.Session;

        await handleFailedPayment(checkoutSession.id);

        break;
      }

      default:
        break;
    }

    res.status(200).json({
      received: true,
    });
  } catch (error) {
    console.error("Stripe webhook processing error:", error);

    // Stripe can retry when it receives a server error
    res.status(500).json({
      success: false,
      message: "Webhook processing failed",
    });
  }
};
