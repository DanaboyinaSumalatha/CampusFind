import { Claim } from "../models/Claim.js";
import { Item } from "../models/Item.js";

export async function createClaim(request, response, next) {
  const { itemId, message } = request.validated.body;
  const item = await Item.findById(itemId);
  if (!item) return next({ status: 404, code: "ITEM_NOT_FOUND", message: "Item report not found." });
  if (item.status !== "Found") {
    return next({ status: 400, code: "ITEM_NOT_CLAIMABLE", message: "Claims can only be submitted for found items." });
  }
  if (String(item.owner) === request.user.id) {
    return next({ status: 400, code: "OWN_ITEM_CLAIM", message: "You cannot submit a claim on your own item report." });
  }

  const claim = await Claim.create({ item: item.id, user: request.user.id, message });
  await claim.populate("item", "itemName category status date location imageUrl imageFileId imageContentType");
  response.status(201).json({ data: claim });
}

export async function listMyClaims(request, response) {
  const filter = { user: request.user.id };
  if (request.validated.query.status) filter.status = request.validated.query.status;
  const claims = await Claim.find(filter)
    .populate("item", "itemName category status date location imageUrl imageFileId imageContentType")
    .sort({ createdAt: -1 });
  response.json({ data: claims });
}

export async function listAllClaims(request, response) {
  const filter = {};
  if (request.validated.query.status) filter.status = request.validated.query.status;
  const claims = await Claim.find(filter)
    .populate("item", "itemName category status date location")
    .populate("user", "name email")
    .sort({ createdAt: -1 });
  response.json({ data: claims });
}

export async function reviewClaim(request, response, next) {
  const { claimId } = request.validated.params;
  const { status } = request.validated.body;
  const session = await Claim.startSession();
  try {
    await session.withTransaction(async () => {
      const claim = await Claim.findById(claimId).session(session);
      if (!claim) {
        throw { status: 404, code: "CLAIM_NOT_FOUND", message: "Claim not found." };
      }
      if (claim.status !== "Pending") {
        throw { status: 409, code: "CLAIM_ALREADY_REVIEWED", message: "Only pending claims can be reviewed." };
      }

      if (status === "Approved") {
        const item = await Item.findOneAndUpdate(
          { _id: claim.item, status: "Found" },
          { $set: { status: "Returned" } },
          { new: true, runValidators: true, session },
        );
        if (!item) {
          throw {
            status: 409,
            code: "ITEM_NOT_AVAILABLE",
            message: "This item is no longer available to return.",
          };
        }
      }

      claim.status = status;
      claim.reviewedBy = request.user.id;
      claim.reviewedAt = new Date();
      await claim.save({ session });
    });

    const claim = await Claim.findById(claimId)
      .populate({ path: "item", select: "itemName category status date location" })
      .populate({ path: "user", select: "name email" })
      .populate({ path: "reviewedBy", select: "name email" });
    return response.json({ data: claim });
  } finally {
    await session.endSession();
  }
}
