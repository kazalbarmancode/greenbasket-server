import { Router } from "express";

import { requireJWT } from "../middlewares/jwt.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";

import {
  adminAIChatController,
} from "../controllers/admin-ai.controller.js";

const router = Router();

router.use(requireJWT);
router.use(requireAdmin);

// Admin AI Chat
router.post("/chat", adminAIChatController);

export default router;