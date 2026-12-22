import "dotenv/config";
import express from "express";

import app from "./app.js";
import { connectDB } from "./config/database.js";
import { initializeAuth } from "./config/auth.js";
import { toNodeHandler } from "better-auth/node";

import { stripeWebhook } from "./controllers/stripe-webhook.controller.js";

import userRoutes from "./routes/user.routes.js";
import productRoutes from "./routes/product.routes.js";
import cartRoutes from "./routes/cart.route.js";
import categoryRoutes from "./routes/category.route.js";
import storeRoutes from "./routes/store.routes.js";
import orderRoutes from "./routes/order.route.js";
import wishlistRoutes from "./routes/wishlist.route.js";
import { checkStripeAccount } from "./config/stripe.js";
import tokenRoutes from "./routes/token.routes.js";
import storeManagerApplicationRoutes from "./routes/store-manager-application.routes.js";
import aiChatRoutes from "./routes/ai-chat.routes.js";
import adminAIRoutes from "./routes/admin-ai.routes.js";
import storeManagerAIRoutes from "./routes/store-manager-ai.routes.js";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    console.log("Starting GreenBasket server...");

    // Connect MongoDB
    await connectDB();
    console.log("MongoDB connected successfully!");
    await checkStripeAccount();

    // Initialize Better Auth
    const auth = initializeAuth();
    console.log("Better Auth initialized!");

    // Stripe Webhook
    // IMPORTANT: Must be registered before express.json()
    app.post(
      "/api/orders/stripe/webhook",
      express.raw({ type: "application/json" }),
      stripeWebhook,
    );

    // Better Auth handler
    app.all("/api/auth/*splat", toNodeHandler(auth));

    // Express body parsers
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    // API routes
    app.use("/api/users", userRoutes);
    app.use("/api/products", productRoutes);
    app.use("/api/orders", orderRoutes);
    app.use("/api/cart", cartRoutes);
    app.use("/api/categories", categoryRoutes);
    app.use("/api/stores", storeRoutes);
    app.use("/api/wishlist", wishlistRoutes);
    app.use("/api/token", tokenRoutes);
    app.use("/api/store-manager-applications", storeManagerApplicationRoutes);
    app.use("/api/ai", aiChatRoutes);
    app.use("/api/admin/ai", adminAIRoutes);
    app.use("/api/store-manager/ai", storeManagerAIRoutes);
    // Health check
    app.get("/health", (_req, res) => {
      res.status(200).json({
        success: true,
        status: "OK",
        message: "Server is healthy!",
      });
    });

    app.listen(PORT, () => {
      console.log(`GreenBasket server running on port ${PORT}`);
      console.log(`Local URL: http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start GreenBasket server:", error);
    process.exit(1);
  }
};

startServer();
