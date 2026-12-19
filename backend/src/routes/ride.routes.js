import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { listRides, getRide, createRide, updateRide, deleteRide } from "../controllers/ride.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", listRides);
router.post("/", createRide);
router.get("/:id", getRide);
router.patch("/:id", updateRide);
router.delete("/:id", deleteRide);

export default router;
