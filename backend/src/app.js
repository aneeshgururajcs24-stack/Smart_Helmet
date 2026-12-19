import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import contactRoutes from "./routes/contact.routes.js";
import deviceRoutes from "./routes/device.routes.js";
import rideRoutes from "./routes/ride.routes.js";
import alertRoutes from "./routes/alert.routes.js";
import { notFoundHandler, errorHandler } from "./middleware/error-handler.js";

export function createApp() {
  const app = express();

  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin) || origin.startsWith("capacitor://") || origin === "https://localhost") {
          return callback(null, true);
        }
        return callback(new Error("CORS origin not allowed"));
      },
      credentials: true,
    }),
  );

  app.use(
    "/api/",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 200,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "RATE_LIMITED", message: "Too many requests. Please try again later." },
    }),
  );

  app.use(express.json({ limit: "100kb" }));

  // Versioned REST API routes (base path /api/v1 per TRD.md)
  app.use("/api/v1/health", healthRoutes);
  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/users", userRoutes);
  app.use("/api/v1/contacts", contactRoutes);
  app.use("/api/v1/devices", deviceRoutes);
  app.use("/api/v1/rides", rideRoutes);
  app.use("/api/v1/alerts", alertRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
