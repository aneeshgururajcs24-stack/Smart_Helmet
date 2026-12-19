import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { listAlerts, getAlert, createAlert } from "../controllers/alert.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", listAlerts);
router.post("/", createAlert);
router.get("/:id", getAlert);

export default router;
