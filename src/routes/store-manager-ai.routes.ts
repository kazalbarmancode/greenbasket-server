import { Router } from "express";

import { requireJWT } from "../middlewares/jwt.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

import {
  storeManagerAIChatController,
} from "../controllers/store-manager-ai.controller.js";

const router = Router();

router.use(requireJWT);
router.use(requireRole("store_manager"));

// Store Manager AI Chat
router.post("/chat", storeManagerAIChatController);

export default router;