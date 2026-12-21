
import type { RequestHandler } from "express";
import { fromNodeHeaders } from "better-auth/node";

import { getAuth } from "../config/auth.js";
import { getDB } from "../config/database.js";
import { signAccessToken } from "../config/jwt.js";
import { ObjectId } from "mongodb";

export const issueAccessToken: RequestHandler = async (
  req,
  res
) => {
  try {
    // Verify Better Auth session
    const auth = getAuth();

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

    // Verify current user from MongoDB
    const db = getDB();

    const dbUser = await db.collection("user").findOne(
      { _id: new ObjectId(userId) },
      {
        projection: {
          role: 1,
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

    if (dbUser.isBlocked === true) {
      res.status(403).json({
        success: false,
        message: "Your account has been blocked.",
      });
      return;
    }

    // Generate short-lived access token
    const accessToken = signAccessToken(userId);

    res.status(200).json({
      success: true,
      message: "Access token generated successfully.",
      data: {
        accessToken,
        tokenType: "Bearer",
        expiresIn: 900,
      },
    });
  } catch (error) {
    console.error("Issue access token error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to generate access token.",
    });
  }
};
