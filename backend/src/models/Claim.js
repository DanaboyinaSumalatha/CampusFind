import mongoose from "mongoose";
import { Item } from "./Item.js";
import { User } from "./User.js";

const claimSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: "Item", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending", required: true, index: true },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "claims" },
);

claimSchema.index(
  { user: 1, item: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ["Pending", "Approved"] } } },
);

claimSchema.pre("validate", async function validateReferences() {
  const [userExists, itemExists, reviewerExists] = await Promise.all([
    this.user ? User.exists({ _id: this.user }) : false,
    this.item ? Item.exists({ _id: this.item }) : false,
    this.reviewedBy ? User.exists({ _id: this.reviewedBy }) : true,
  ]);
  if (!userExists) this.invalidate("user", "The claimant does not exist.");
  if (!itemExists) this.invalidate("item", "The claimed item does not exist.");
  if (!reviewerExists) this.invalidate("reviewedBy", "The claim reviewer does not exist.");
});

claimSchema.set("toJSON", {
  transform(document, result) {
    delete result.__v;
    result.id = document.id;
    result.claimant = result.user;
    delete result.user;
    return result;
  },
});

export const Claim = mongoose.model("Claim", claimSchema, "claims");
