import "dotenv/config";
import express from "express";

import app from "./app.js";
import { connectDB } from "./config/database.js";
import { createAuth } from "./config/auth.js";
import { toNodeHandler } from "better-auth/node";
const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    console.log("Starting GreenBasket server...");

    await connectDB();

    const auth = createAuth();

    app.all("/api/auth/*splat", toNodeHandler(auth));

    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    app.listen(PORT, () => {
      console.log(`GreenBasket server running on port ${PORT}`);
      console.log(`Local URL: http://localhost:${PORT}`);
      console.log("Better Auth is ready!");
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
