import mongoose from "mongoose";
import { User } from "./User.js";

export const ITEM_CATEGORIES = [
  "Mobile Phones",
  "Laptops",
  "Chargers and Charging Cables",
  "College ID Cards",
  "Earphones and Headphones",
  "Wallets",
  "Keys",
  "Books and Notebooks",
  "Smart Watches",
  "Bags",
  "Other Items",
];

const itemSchema = new mongoose.Schema(
  {
    itemName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    category: { type: String, required: true, enum: ITEM_CATEGORIES },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 },
    date: { type: Date, required: true, validate: { validator: (value) => value <= new Date(), message: "Date cannot be in the future." } },
    location: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    status: { type: String, required: true, enum: ["Lost", "Found", "Returned"], index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    imageUrl: { type: String, trim: true, default: null },
    imageFileId: { type: mongoose.Schema.Types.ObjectId, default: null },
    imageContentType: { type: String, enum: ["image/jpeg", "image/png", "image/webp", null], default: null },
  },
  { timestamps: true, collection: "items" },
);

itemSchema.index({ itemName: "text", description: "text" });
itemSchema.index({ category: 1, status: 1, date: -1 });

itemSchema.pre("validate", async function validateOwnerReference() {
  if (!this.owner) return;
  if (!(await User.exists({ _id: this.owner }))) {
    this.invalidate("owner", "The item owner does not exist.");
  }
});

itemSchema.set("toJSON", {
  transform(document, result) {
    delete result.__v;
    delete result.imageFileId;
    delete result.imageContentType;
    result.imageUrl = document.imageFileId
      ? `/api/items/${document.id}/image`
      : (document.imageUrl ?? null);
    result.name = result.itemName;
    delete result.itemName;
    result.id = document.id;
    delete result._id;
    result.owner = document.owner?._id
      ? {
          id: String(document.owner._id),
          name: document.owner.name,
          email: document.owner.email,
        }
      : String(document.owner);
    return result;
  },
});

export const Item = mongoose.model("Item", itemSchema, "items");
