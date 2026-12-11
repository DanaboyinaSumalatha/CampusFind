import { Router } from "express";
import { listAllClaims, reviewClaim } from "../controllers/claimController.js";
import { dashboardStats, listAdminItems } from "../controllers/adminController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { adminItemsSchema, listClaimsSchema, reviewClaimSchema } from "../validation/claimSchemas.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.get("/dashboard", asyncHandler(dashboardStats));
router.get("/items", validate(adminItemsSchema), asyncHandler(listAdminItems));
router.get("/claims", validate(listClaimsSchema), asyncHandler(listAllClaims));
router.patch("/claims/:claimId", validate(reviewClaimSchema), asyncHandler(reviewClaim));

export default router;
