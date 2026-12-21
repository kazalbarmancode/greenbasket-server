
import type { RequestHandler } from "express";

export const requireAdmin: RequestHandler = (
  _req,
  res,
  next
) => {
  const user = res.locals.user;

  if (!user) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  if (user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Admin access required.",
    });
    return;
  }

  next();
};
