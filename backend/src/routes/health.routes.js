import { Router } from "express";
import { getDbStatus } from "../config/db.js";

const router = Router();

// GET /api/v1/health — lets the app and developer verify server + database status
router.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "smart-helmet-backend",
    database: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

export default router;
