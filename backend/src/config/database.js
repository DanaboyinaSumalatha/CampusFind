import mongoose from "mongoose";
import { env } from "./env.js";

mongoose.connection.on("error", () => {
  console.error("MongoDB connection error; connection details omitted.");
});

export async function connectDatabase() {
  mongoose.set("strictQuery", true);
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: env.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
    });
  } catch {
    throw new Error("Unable to connect to MongoDB. Check MONGODB_URI and network access; connection details omitted.");
  }
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
