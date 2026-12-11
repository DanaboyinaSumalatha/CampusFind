import { Router } from "express";
import { studentDashboardStats } from "../controllers/adminController.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", requireAuth, asyncHandler(studentDashboardStats));

export default router;
