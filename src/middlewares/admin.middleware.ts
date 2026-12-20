import type { RequestHandler } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../config/database.js";

export const requireAdmin: RequestHandler = async (
  _req,
  res,
  next
) => {
  try {
    const userId = res.locals.user?.id;

    if (!userId || !ObjectId.isValid(userId)) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const db = getDB();

    const user = await db.collection("user").findOne(
      { _id: new ObjectId(userId) },
      { projection: { role: 1, isBlocked: 1 } }
    );

    if (!user || user.isBlocked === true) {
      res.status(403).json({
        success: false,
        message: "Access denied",
      });
      return;
    }

    if (user.role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Admin access required",
      });
      return;
    }

    next();
  } catch (error) {
    console.error("Admin authorization error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to verify admin access",
    });
  }
};