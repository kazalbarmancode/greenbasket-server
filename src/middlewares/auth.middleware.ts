
import type { RequestHandler } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { ObjectId } from "mongodb";

import { getAuth } from "../config/auth.js";
import { getDB } from "../config/database.js";

export const requireAuth: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
    const auth = getAuth();

    // Check Better Auth session
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user) {
      res.status(401).json({
        success: false,
        message: "Please login first.",
      });
      return;
    }

    const userId = session.user.id;

    if (!ObjectId.isValid(userId)) {
      res.status(401).json({
        success: false,
        message: "Invalid user account.",
      });
      return;
    }

    // Check user status from MongoDB
    const db = getDB();

    const dbUser = await db.collection("user").findOne(
      { _id: new ObjectId(userId) },
      {
        projection: {
          isBlocked: 1,
        },
      }
    );

    if (!dbUser) {
      res.status(401).json({
        success: false,
        message: "User account not found.",
      });
      return;
    }

    // Reject blocked users
    if (dbUser.isBlocked === true) {
      res.status(403).json({
        success: false,
        message: "Your account has been blocked. Please contact support.",
      });
      return;
    }

    // Save authenticated user information
    res.locals.user = session.user;
    res.locals.authSession = session.session;

    next();
  } catch (error) {
    console.error("Authentication Error:", error);

    res.status(401).json({
      success: false,
      message: "Authentication failed.",
    });
  }
};
