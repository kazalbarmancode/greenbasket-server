
import type { RequestHandler } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth } from "../config/auth.js";

export const requireAuth: RequestHandler = async (
  req,
  res,
  next
) => {
  try {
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
