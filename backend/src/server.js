import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";

async function startServer() {
  try {
    await connectDatabase();
  } catch {
    console.error("CampusFind API startup failed: MongoDB is unavailable. Check backend/.env and Atlas network access; connection details omitted.");
    process.exitCode = 1;
    return;
  }

  console.log("MongoDB connected.");
  const server = createApp().listen(env.PORT, () => {
    console.log(`CampusFind API listening on port ${env.PORT}`);
  });

  async function shutdown(signal) {
    console.log(`${signal} received; shutting down.`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

await startServer();
