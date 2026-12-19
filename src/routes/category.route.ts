
import { Router } from "express";
import { getActiveCategoriesController } from "../controllers/category.controller.js";

const router = Router();

// GET /api/categories
router.get("/", getActiveCategoriesController);

export default router;
