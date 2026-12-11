import mongoose from "mongoose";
import { Claim } from "../models/Claim.js";
import { Item } from "../models/Item.js";

const GRIDFS_BUCKET = "itemImages";

export async function listItems(request, response) {
  const { name, category, status, sort, page, limit } = request.validated.query;
  const filter = {};
  if (name) filter.itemName = { $regex: escapeRegex(name), $options: "i" };
  if (category) filter.category = category;
  if (status) filter.status = status;

  const sortBy = {
    newest: { date: -1, createdAt: -1 },
    oldest: { date: 1, createdAt: 1 },
    "name-asc": { itemName: 1 },
    "name-desc": { itemName: -1 },
  }[sort];
  const [items, total] = await Promise.all([
    Item.find(filter).sort(sortBy).skip((page - 1) * limit).limit(limit),
    Item.countDocuments(filter),
  ]);
  response.json({ data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}

export async function getItem(request, response, next) {
  const item = await Item.findById(request.validated.params.itemId);
  if (!item) return next({ status: 404, code: "ITEM_NOT_FOUND", message: "Item report not found." });
  return response.json({ data: item });
}

export async function createItem(request, response) {
  const { name, ...itemFields } = request.validated.body;
  const item = await Item.create({ ...itemFields, itemName: name, owner: request.user.id });
  if (request.file) {
    const file = await storeImage(request, item.id);
    item.imageFileId = file.id;
    item.imageContentType = request.file.mimetype;
    item.imageUrl = `/api/items/${item.id}/image`;
    await item.save();
  }
  response.status(201).json({ data: item });
}

export async function updateItem(request, response, next) {
  const item = await Item.findById(request.validated.params.itemId);
  if (!item) return next({ status: 404, code: "ITEM_NOT_FOUND", message: "Item report not found." });
  if (!canManageItem(request.user, item)) {
    return next({ status: 403, code: "FORBIDDEN", message: "You can only update your own item reports." });
  }

  const { name, ...itemFields } = request.validated.body;
  Object.assign(item, itemFields);
  if (name !== undefined) item.itemName = name;
  if (request.file) {
    const oldImageId = item.imageFileId;
    const file = await storeImage(request, item.id);
    item.imageFileId = file.id;
    item.imageContentType = request.file.mimetype;
    item.imageUrl = `/api/items/${item.id}/image`;
    await item.save();
    if (oldImageId) await deleteImage(oldImageId);
  } else {
    await item.save();
  }
  return response.json({ data: item });
}

export async function deleteItem(request, response, next) {
  const item = await Item.findById(request.validated.params.itemId);
  if (!item) return next({ status: 404, code: "ITEM_NOT_FOUND", message: "Item report not found." });
  if (!canManageItem(request.user, item)) {
    return next({ status: 403, code: "FORBIDDEN", message: "You can only delete your own item reports." });
  }
  const imageFileId = item.imageFileId;
  const session = await Item.startSession();
  try {
    await session.withTransaction(async () => {
      await Claim.deleteMany({ item: item._id }, { session });
      const deleted = await Item.findOneAndDelete({ _id: item._id }, { session });
      if (!deleted) {
        throw { status: 404, code: "ITEM_NOT_FOUND", message: "Item report not found." };
      }
    });
  } finally {
    await session.endSession();
  }
  if (imageFileId) await deleteImage(imageFileId);
  return response.status(204).end();
}

export async function getItemImage(request, response, next) {
  const item = await Item.findById(request.validated.params.itemId);
  if (!item) return next({ status: 404, code: "ITEM_NOT_FOUND", message: "Item report not found." });
  if (!item.imageFileId) return next({ status: 404, code: "IMAGE_NOT_FOUND", message: "This item has no stored image." });

  response.set("Content-Type", item.imageContentType);
  response.set("Cache-Control", "public, max-age=300");
  const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: GRIDFS_BUCKET });
  const stream = bucket.openDownloadStream(item.imageFileId);
  stream.on("error", (error) => next(error));
  stream.pipe(response);
}

function storeImage(request, itemId) {
  const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: GRIDFS_BUCKET });
  const uploadStream = bucket.openUploadStream(`${itemId}-${Date.now()}`, {
    contentType: request.file.mimetype,
    metadata: { itemId: String(itemId), ownerId: String(request.user.id) },
  });
  return new Promise((resolve, reject) => {
    uploadStream.once("error", reject);
    uploadStream.once("finish", () => resolve(uploadStream));
    uploadStream.end(request.file.buffer);
  });
}

function deleteImage(fileId) {
  const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: GRIDFS_BUCKET });
  return bucket.delete(new mongoose.Types.ObjectId(fileId)).catch((error) => {
    if (error.codeName === "FileNotFound") return;
    throw error;
  });
}

function canManageItem(user, item) {
  return user.role === "admin" || String(item.owner) === user.id;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
