
import type { RequestHandler } from "express";
import { ObjectId } from "mongodb";

import { verifyAccessToken } from "../config/jwt.js";
import { getDB } from "../config/database.js";

export const requireJWT: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Access token is required.",
      });
      return;
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Access token is missing.",
      });
      return;
    }

    // Verify JWT signature and expiration
    const payload = verifyAccessToken(token);

    if (!ObjectId.isValid(payload.sub)) {
      res.status(401).json({
        success: false,
        message: "Invalid user token.",
      });
      return;
    }

    // Fetch current user from MongoDB
    const db = getDB();

    const user = await db.collection("user").findOne(
      { _id: new ObjectId(payload.sub) },
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          isBlocked: 1,
        },
      }
    );

    if (!user) {
      res.status(401).json({
        success: false,
        message: "User account not found.",
      });
      return;
    }

    if (user.isBlocked === true) {
      res.status(403).json({
        success: false,
        message: "Your account has been blocked.",
      });
      return;
    }

    if (
      !["admin", "store_manager", "customer"].includes(
        user.role as string
      )
    ) {
      res.status(403).json({
        success: false,
        message: "Invalid user role.",
      });
      return;
    }

    // Set current database user
    res.locals.user = {
      id: payload.sub,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message:
        error instanceof Error &&
        error.name === "TokenExpiredError"
          ? "Access token has expired."
          : "Invalid access token.",
    });
  }
};
