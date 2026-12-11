import assert from "node:assert/strict";
import { test } from "node:test";
import { config } from "dotenv";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";

config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });
process.env.NODE_ENV ??= "test";
process.env.JWT_SECRET ??= "test-only-campusfind-jwt-secret-at-least-32-chars";
process.env.MONGODB_URI ??= "mongodb://127.0.0.1:27017/campusfind_test";

const { env } = await import("../src/config/env.js");
const atlasConfigured = env.MONGODB_URI.startsWith("mongodb+srv://");

test("configured MongoDB Atlas URI accepts a read-only ping", {
  skip: atlasConfigured ? false : "No MongoDB Atlas URI configured in backend/.env",
}, async () => {
  const connection = mongoose.createConnection(env.MONGODB_URI, {
    serverSelectionTimeoutMS: env.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
  });

  try {
    await connection.asPromise();
    const result = await connection.db.admin().ping();
    assert.equal(result.ok, 1);
  } catch {
    assert.fail("Atlas connectivity check failed; verify the private URI, database user, and network access. Details omitted.");
  } finally {
    if (connection.readyState !== 0) await connection.close();
  }
});
