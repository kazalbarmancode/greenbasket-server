import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/me", requireAuth, (req, res) => {
  res.status(200).json({
    success: true,
    message: "User authenticated successfully!",
    user: res.locals.user,
  });
});

export default router;