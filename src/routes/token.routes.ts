import { Router } from "express";
import { issueAccessToken } from "../controllers/token.controller.js";

const router = Router();

router.post("/issue", issueAccessToken);

export default router;