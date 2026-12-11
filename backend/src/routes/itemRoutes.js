import { Router } from "express";
import {
  createItem,
  deleteItem,
  getItem,
  getItemImage,
  listItems,
  updateItem,
} from "../controllers/itemController.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { parseItemImage, uploadErrorHandler, verifyItemImage } from "../middleware/itemUpload.js";
import { validate } from "../middleware/validate.js";
import { createItemSchema, itemIdSchema, listItemsSchema, updateItemSchema } from "../validation/itemSchemas.js";

const router = Router();

router.get("/", validate(listItemsSchema), asyncHandler(listItems));
router.get("/:itemId/image", requireAuth, validate(itemIdSchema), asyncHandler(getItemImage));
router.get("/:itemId", validate(itemIdSchema), asyncHandler(getItem));
router.post("/", requireAuth, parseItemImage, uploadErrorHandler, verifyItemImage, validate(createItemSchema), asyncHandler(createItem));
router.patch("/:itemId", requireAuth, parseItemImage, uploadErrorHandler, verifyItemImage, validate(updateItemSchema), asyncHandler(updateItem));
router.delete("/:itemId", requireAuth, validate(itemIdSchema), asyncHandler(deleteItem));

export default router;
