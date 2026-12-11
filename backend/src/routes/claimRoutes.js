import { Router } from "express";
import { createClaim, listMyClaims } from "../controllers/claimController.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { createClaimSchema, listClaimsSchema } from "../validation/claimSchemas.js";

const router = Router();

router.use(requireAuth);
router.get("/me", validate(listClaimsSchema), asyncHandler(listMyClaims));
router.post("/", validate(createClaimSchema), asyncHandler(createClaim));

export default router;
