import { Router } from "express";
import { getAllUsers } from "../controllers/user.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

router.get("/", requireAuth, requireRole("admin"), getAllUsers);

export default router;