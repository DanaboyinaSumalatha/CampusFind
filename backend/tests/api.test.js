import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-only-campusfind-jwt-secret-at-least-32-chars";
process.env.JWT_EXPIRES_IN = "1h";
process.env.CLIENT_ORIGINS = "http://localhost:5173";
const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
process.env.MONGODB_URI = mongo.getUri("campusfind_test");

const [{ createApp }, { connectDatabase, disconnectDatabase }, { Claim }, { Item }, { User }, jwtModule, envModule] = await Promise.all([
  import("../src/app.js"),
  import("../src/config/database.js"),
  import("../src/models/Claim.js"),
  import("../src/models/Item.js"),
  import("../src/models/User.js"),
  import("jsonwebtoken"),
  import("../src/config/env.js"),
]);
const app = createApp();
const jwt = jwtModule.default;
const { env } = envModule;
let studentToken;
let secondStudentToken;
let adminToken;
let secondStudentId;
let foundItemId;
let lostItemId;
const sampleJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

before(async () => {
  await connectDatabase();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Item.deleteMany({}), Claim.deleteMany({})]);
  const [student, secondStudent, admin] = await Promise.all([
    createUser("Student One", "one@campus.edu", "student"),
    createUser("Student Two", "two@campus.edu", "student"),
    createUser("Admin User", "admin@campus.edu", "admin"),
  ]);
  studentToken = student.token;
  secondStudentToken = secondStudent.token;
  adminToken = admin.token;
  secondStudentId = secondStudent.userId;
  const [found, lost] = await Promise.all([
    createItem(student.userId, { itemName: "Found blue notebook", status: "Found" }),
    createItem(student.userId, { itemName: "Lost laptop", status: "Lost" }),
  ]);
  foundItemId = String(found._id);
  lostItemId = String(lost._id);
});

after(async () => {
  await disconnectDatabase();
  await mongo.stop();
});

test("register and login validate credentials and public registration cannot create admins", async () => {
  const registration = await request(app).post("/api/auth/register").send({
    name: "New Student",
    email: "NEW@campus.edu",
    password: "student-password",
  });
  assert.equal(registration.status, 201);
  assert.equal(registration.body.data.user.role, "student");
  assert.equal(registration.body.data.user.email, "new@campus.edu");
  assert.equal(registration.body.data.user.passwordHash, undefined);
  assert.ok(registration.body.data.token);
  const storedUser = await User.findById(registration.body.data.user.id).select("+passwordHash");
  assert.notEqual(storedUser.passwordHash, "student-password");
  assert.equal(await bcrypt.compare("student-password", storedUser.passwordHash), true);

  const invalid = await request(app).post("/api/auth/register").send({
    name: "Admin Please",
    email: "other@campus.edu",
    password: "student-password",
    role: "admin",
  });
  assert.equal(invalid.status, 400);

  const login = await request(app).post("/api/auth/login").send({
    email: "new@campus.edu",
    password: "student-password",
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.data.user.role, "student");

  const rejected = await request(app).post("/api/auth/login").send({
    email: "new@campus.edu",
    password: "wrong-password",
  });
  assert.equal(rejected.status, 401);
});

test("the three models persist to the required collections and enforce references and CRUD", async () => {
  assert.equal(User.collection.collectionName, "users");
  assert.equal(Item.collection.collectionName, "items");
  assert.equal(Claim.collection.collectionName, "claims");

  const user = await User.create({
    name: "CRUD Student",
    email: "crud@campus.edu",
    passwordHash: "bcrypt-hash-test-only",
  });
  user.name = "Updated CRUD Student";
  await user.save();
  assert.equal((await User.findById(user.id)).name, "Updated CRUD Student");
  await User.findByIdAndDelete(user.id);
  assert.equal(await User.exists({ _id: user.id }), null);

  const item = await Item.findById(foundItemId);
  assert.equal(item.itemName, "Found blue notebook");
  assert.equal(String(item.owner), String((await User.findOne({ email: "one@campus.edu" })).id));

  item.location = "Updated library entrance";
  await item.save();
  assert.equal((await Item.findById(foundItemId)).location, "Updated library entrance");

  const claim = await Claim.create({
    item: foundItemId,
    user: secondStudentId,
    message: "I can identify the notebook cover and notes.",
  });
  const relatedClaim = await Claim.findById(claim.id).populate("user").populate("item");
  assert.equal(relatedClaim.user.email, "two@campus.edu");
  assert.equal(relatedClaim.item.itemName, "Found blue notebook");
  await Claim.findByIdAndDelete(claim.id);
  assert.equal(await Claim.exists({ _id: claim.id }), null);

  await Item.findByIdAndDelete(foundItemId);
  assert.equal(await Item.exists({ _id: foundItemId }), null);
});

test("item endpoints return clear invalid-ID and missing-item responses", async () => {
  const invalid = await request(app).get("/api/items/not-an-object-id");
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, "VALIDATION_ERROR");

  const missing = await request(app).get(`/api/items/${new mongoose.Types.ObjectId()}`);
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, "ITEM_NOT_FOUND");
});

test("normalized unique email and required MongoDB references are enforced", async () => {
  await User.create({
    name: "Duplicate Email",
    email: "ONE@CAMPUS.EDU",
    passwordHash: "hashed-test-password",
  }).then(
    () => assert.fail("Expected duplicate email to be rejected."),
    (error) => assert.equal(error.code, 11000),
  );

  const missingUserId = new mongoose.Types.ObjectId();
  const missingItemId = new mongoose.Types.ObjectId();
  await assert.rejects(
    Item.create({
      itemName: "Orphan item",
      category: "Other Items",
      description: "An item without a valid owner reference.",
      date: new Date(),
      location: "Campus",
      status: "Lost",
      owner: missingUserId,
    }),
    (error) => error.name === "ValidationError" && Boolean(error.errors.owner),
  );
  await assert.rejects(
    Claim.create({
      item: missingItemId,
      user: missingUserId,
      message: "A claim with references that do not exist.",
    }),
    (error) => error.name === "ValidationError"
      && Boolean(error.errors.item)
      && Boolean(error.errors.user),
  );
});

test("item list supports name/category/status filters and sorting", async () => {
  const response = await request(app).get("/api/items")
    .query({ name: "notebook", category: "Books and Notebooks", status: "Found", sort: "name-asc" });
  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 1);
  assert.equal(response.body.data[0].id, foundItemId);
  assert.equal(response.body.data[0].imageUrl, null);
  assert.equal(response.body.pagination.total, 1);
});

test("item create validates fields, persists an image in GridFS, and serves the image to authenticated users", async () => {
  const invalid = await request(app).post("/api/items")
    .set("Authorization", `Bearer ${studentToken}`)
    .field("name", "x")
    .field("category", "No category")
    .field("description", "tiny")
    .field("date", "2099-01-01")
    .field("location", "x")
    .field("status", "Found");
  assert.equal(invalid.status, 400);

  const invalidImageType = await request(app).post("/api/items")
    .set("Authorization", `Bearer ${studentToken}`)
    .field("name", "Invalid photo item")
    .field("category", "Other Items")
    .field("description", "An item for checking upload validation.")
    .field("date", new Date().toISOString().slice(0, 10))
    .field("location", "Main hall")
    .field("status", "Found")
    .attach("image", Buffer.from("not-an-image"), { filename: "notes.txt", contentType: "text/plain" });
  assert.equal(invalidImageType.status, 400);

  const invalidImageContent = await request(app).post("/api/items")
    .set("Authorization", `Bearer ${studentToken}`)
    .field("name", "Fake photo item")
    .field("category", "Other Items")
    .field("description", "An item for checking image content validation.")
    .field("date", new Date().toISOString().slice(0, 10))
    .field("location", "Main hall")
    .field("status", "Found")
    .attach("image", Buffer.from("not-jpeg-data"), { filename: "fake.jpg", contentType: "image/jpeg" });
  assert.equal(invalidImageContent.status, 400);

  const created = await request(app).post("/api/items")
    .set("Authorization", `Bearer ${studentToken}`)
    .field("name", "New headphones")
    .field("category", "Earphones and Headphones")
    .field("description", "Black headphones with a silver stripe.")
    .field("date", new Date().toISOString().slice(0, 10))
    .field("location", "Main hall")
    .field("status", "Found")
    .attach("image", sampleJpeg, { filename: "headphones.jpg", contentType: "image/jpeg" });
  assert.equal(created.status, 201);
  assert.match(created.body.data.imageUrl, new RegExp(`^/api/items/${created.body.data.id}/image$`));

  const image = await request(app).get(created.body.data.imageUrl)
    .set("Authorization", `Bearer ${studentToken}`);
  assert.equal(image.status, 200);
  assert.equal(image.headers["content-type"], "image/jpeg");
  assert.deepEqual(image.body, sampleJpeg);

  const anonymousImage = await request(app).get(created.body.data.imageUrl);
  assert.equal(anonymousImage.status, 401);
});

test("item owners can update/delete their own reports, but other students cannot", async () => {
  const forbidden = await request(app).patch(`/api/items/${foundItemId}`)
    .set("Authorization", `Bearer ${secondStudentToken}`)
    .send({ name: "Changed by another student" });
  assert.equal(forbidden.status, 403);

  const update = await request(app).patch(`/api/items/${foundItemId}`)
    .set("Authorization", `Bearer ${studentToken}`)
    .send({ name: "Updated blue notebook" });
  assert.equal(update.status, 200);
  assert.equal(update.body.data.name, "Updated blue notebook");

  const deleted = await request(app).delete(`/api/items/${foundItemId}`)
    .set("Authorization", `Bearer ${studentToken}`);
  assert.equal(deleted.status, 204);
  assert.equal(await Item.countDocuments({ _id: foundItemId }), 0);
});

test("students can submit and view only their own claims; duplicate and lost-item claims are rejected", async () => {
  const lostClaim = await request(app).post("/api/claims")
    .set("Authorization", `Bearer ${secondStudentToken}`)
    .send({ itemId: lostItemId, message: "I can describe this lost item well." });
  assert.equal(lostClaim.status, 400);

  const submitted = await request(app).post("/api/claims")
    .set("Authorization", `Bearer ${secondStudentToken}`)
    .send({ itemId: foundItemId, message: "I can identify the notebook cover and notes." });
  assert.equal(submitted.status, 201);
  assert.equal(submitted.body.data.status, "Pending");

  const duplicate = await request(app).post("/api/claims")
    .set("Authorization", `Bearer ${secondStudentToken}`)
    .send({ itemId: foundItemId, message: "I can also identify the notebook cover." });
  assert.equal(duplicate.status, 409);

  const rejectedClaim = await Claim.findOne({ user: secondStudentId, item: foundItemId });
  rejectedClaim.status = "Rejected";
  await rejectedClaim.save();
  const afterRejection = await request(app).post("/api/claims")
    .set("Authorization", `Bearer ${secondStudentToken}`)
    .send({ itemId: foundItemId, message: "I have new details for another review." });
  assert.equal(afterRejection.status, 201);

  const mine = await request(app).get("/api/claims/me")
    .set("Authorization", `Bearer ${secondStudentToken}`);
  assert.equal(mine.status, 200);
  assert.equal(mine.body.data.length, 2);
  assert.deepEqual(mine.body.data.map((claim) => claim.status).sort(), ["Pending", "Rejected"]);

  const other = await request(app).get("/api/claims/me")
    .set("Authorization", `Bearer ${studentToken}`);
  assert.equal(other.body.data.length, 0);
});

test("admin claim decisions and report management are role protected", async () => {
  const claim = await Claim.create({
    item: foundItemId,
    user: secondStudentId,
    message: "I know a specific detail about the item.",
  });

  const deniedReview = await request(app).patch(`/api/admin/claims/${claim.id}`)
    .set("Authorization", `Bearer ${studentToken}`)
    .send({ status: "Approved" });
  assert.equal(deniedReview.status, 403);

  const approved = await request(app).patch(`/api/admin/claims/${claim.id}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "Approved" });
  assert.equal(approved.status, 200);
  assert.equal(approved.body.data.status, "Approved");
  assert.equal((await Item.findById(foundItemId)).status, "Returned");
  assert.equal(await Claim.countDocuments(), 1);
  const claimAfterReturn = await request(app).post("/api/claims")
    .set("Authorization", `Bearer ${secondStudentToken}`)
    .send({ itemId: foundItemId, message: "I can identify the returned item." });
  assert.equal(claimAfterReturn.status, 400);

  const repeat = await request(app).patch(`/api/admin/claims/${claim.id}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "Rejected" });
  assert.equal(repeat.status, 409);

  const adminItems = await request(app).get("/api/admin/items")
    .set("Authorization", `Bearer ${adminToken}`)
    .query({ status: "Lost" });
  assert.equal(adminItems.status, 200);
  assert.equal(adminItems.body.data.length, 1);

  const adminStats = await request(app).get("/api/admin/dashboard")
    .set("Authorization", `Bearer ${adminToken}`);
  assert.equal(adminStats.status, 200);
  assert.equal(adminStats.body.data.lostItems, 1);
  assert.equal(adminStats.body.data.foundItems, 0);
  assert.equal(adminStats.body.data.totalReports, 2);
  assert.equal(adminStats.body.data.totalClaims, 1);
});

test("student dashboard returns Mongo-backed aggregate counts", async () => {
  const response = await request(app).get("/api/dashboard")
    .set("Authorization", `Bearer ${studentToken}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.lostItems, 1);
  assert.equal(response.body.data.foundItems, 1);
  assert.equal(response.body.data.myReports, 2);
  assert.equal(response.body.data.myPendingClaims, 0);
});

async function createUser(name, email, role) {
  const user = await User.create({
    name,
    email,
    role,
    passwordHash: "unused-test-hash",
  });
  const token = jwt.sign({ role }, env.JWT_SECRET, { subject: user.id, expiresIn: "1h" });
  return { userId: user.id, token };
}

function createItem(owner, overrides) {
  return Item.create({
    itemName: "Sample item",
    category: "Books and Notebooks",
    description: "An item for isolated backend workflow tests.",
    date: new Date("2026-12-10T12:00:00Z"),
    location: "Campus library",
    status: "Found",
    owner,
    ...overrides,
  });
}
