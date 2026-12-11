import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { asyncHandler } from "./asyncHandler.js";

export const requireAuth = asyncHandler(async (request, _response, next) => {
  const [scheme, token] = (request.get("authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return next({ status: 401, code: "AUTH_REQUIRED", message: "A bearer token is required." });
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    return next({ status: 401, code: "INVALID_TOKEN", message: "The access token is invalid or expired." });
  }

  if (typeof payload !== "object" || typeof payload.sub !== "string") {
    return next({ status: 401, code: "INVALID_TOKEN", message: "The access token is invalid or expired." });
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return next({ status: 401, code: "INVALID_TOKEN", message: "The access token is no longer valid." });
  }

  request.user = user;
  return next();
});

export function requireRole(...roles) {
  return function authorizeRole(request, _response, next) {
    if (!request.user || !roles.includes(request.user.role)) {
      return next({ status: 403, code: "FORBIDDEN", message: "You do not have permission to access this resource." });
    }
    return next();
  };
}
