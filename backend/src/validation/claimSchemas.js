import { z } from "zod";

const mongoId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID.");
const claimStatus = z.enum(["Pending", "Approved", "Rejected"]);

export const createClaimSchema = z.object({
  body: z.object({
    itemId: mongoId,
    message: z.string().trim().min(10).max(1000),
  }).strict(),
  params: z.object({}),
  query: z.object({}),
});

export const listClaimsSchema = z.object({
  body: z.object({}),
  params: z.object({}),
  query: z.object({ status: claimStatus.optional() }).strict(),
});

export const reviewClaimSchema = z.object({
  body: z.object({ status: z.enum(["Approved", "Rejected"]) }).strict(),
  params: z.object({ claimId: mongoId }),
  query: z.object({}),
});

export const adminItemsSchema = z.object({
  body: z.object({}),
  params: z.object({}),
  query: z.object({ status: z.enum(["Lost", "Found", "Returned"]).optional() }).strict(),
});
