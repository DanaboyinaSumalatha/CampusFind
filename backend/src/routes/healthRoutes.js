import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

router.get("/", (_request, response) => {
  const connected = mongoose.connection.readyState === 1;
  response.status(connected ? 200 : 503).json({
    data: {
      status: connected ? "ok" : "database_unavailable",
      database: connected ? "connected" : "disconnected",
    },
  });
});

export default router;
