
import { Router } from "express";

import { chatWithAI } from "../controllers/ai-chat.controller.js";

import { requireJWT } from "../middlewares/jwt.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

// Only authenticated customers can use the grocery assistant.
router.use(requireJWT);
router.use(requireRole("customer"));

router.post("/chat", chatWithAI);

export default router;
