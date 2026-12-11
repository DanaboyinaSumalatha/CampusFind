import { Router } from "express";
import rateLimit from "express-rate-limit";
import { currentUser, login, register } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../validation/authSchemas.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { code: "RATE_LIMITED", message: "Too many login attempts. Try again later." } },
});

router.post("/register", validate(registerSchema), asyncHandler(register));
router.post("/login", loginLimiter, validate(loginSchema), asyncHandler(login));
router.get("/me", requireAuth, currentUser);

export default router;
