import { z } from "zod";
import { ITEM_CATEGORIES } from "../models/Item.js";

const mongoId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid item ID.");
const itemBody = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.enum(ITEM_CATEGORIES),
  description: z.string().trim().min(10).max(500),
  date: z.coerce.date().max(new Date(), "Date cannot be in the future."),
  location: z.string().trim().min(2).max(200),
  status: z.enum(["Lost", "Found"]),
}).strict();

export const createItemSchema = z.object({
  body: itemBody,
  params: z.object({}),
  query: z.object({}),
});

export const updateItemSchema = z.object({
  body: itemBody.partial().refine((body) => Object.keys(body).length > 0, "Provide at least one field to update."),
  params: z.object({ itemId: mongoId }),
  query: z.object({}),
});

export const itemIdSchema = z.object({
  body: z.object({}),
  params: z.object({ itemId: mongoId }),
  query: z.object({}),
});

export const listItemsSchema = z.object({
  body: z.object({}),
  params: z.object({}),
  query: z.object({
    name: z.string().trim().max(120).optional(),
    category: z.enum(ITEM_CATEGORIES).optional(),
    status: z.enum(["Lost", "Found", "Returned"]).optional(),
    sort: z.enum(["newest", "oldest", "name-asc", "name-desc"]).default("newest"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  }).strict(),
});
