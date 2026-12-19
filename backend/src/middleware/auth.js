import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      error: "UNAUTHORIZED",
      message: "Authentication required. Provide a valid Bearer token.",
    });
  }

  try {
    const payload = jwt.verify(token, env.jwtAccessSecret);
    req.user = { id: payload.sub, userId: payload.userId };
    return next();
  } catch {
    return res.status(401).json({
      error: "TOKEN_INVALID",
      message: "Session expired or invalid. Please sign in again.",
    });
  }
}
