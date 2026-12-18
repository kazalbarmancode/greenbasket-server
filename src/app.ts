
import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import productRoutes from "./routes/product.routes.js";

const app = express();

// CORS must be before all API routes
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Body parser
app.use(express.json());

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);

// Home route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "GreenBasket API is running!",
  });
});

// Health route
app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    status: "OK",
    message: "Server is healthy!",
  });
});

export default app;
