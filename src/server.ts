import "dotenv/config";
import express from "express";

import app from "./app.js";
import { connectDB } from "./config/database.js";
import { initializeAuth } from "./config/auth.js";
import { toNodeHandler } from "better-auth/node";

import userRoutes from "./routes/user.routes.js";
import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.route.js";
import cartRoutes from "./routes/cart.route.js";
import categoryRoutes from "./routes/category.route.js";
import storeRoutes from "./routes/store.routes.js";

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    console.log("Starting GreenBasket server...");

    // Step 1: Connect MongoDB
    await connectDB();
    console.log("MongoDB connected successfully!");

    // Step 2: Initialize Better Auth after MongoDB connection
    const auth = initializeAuth();
    console.log("Better Auth initialized!");

    // Step 3: Register Better Auth handler before body parsers
    app.all("/api/auth/*splat", toNodeHandler(auth));

    // Step 4: Express body parsers
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    // Step 5: API routes
    app.use("/api/users", userRoutes);
    app.use("/api/products", productRoutes);
    app.use("/api/orders", orderRoutes);
    app.use("/api/cart", cartRoutes);
    app.use("/api/categories", categoryRoutes);
    app.use("/api/stores", storeRoutes);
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
