import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/me", requireAuth, (_req, res) => {
  res.status(200).json({
    success: true,
    message: "User authenticated successfully!",
    user: res.locals.authUser,
  });
});

export default router;