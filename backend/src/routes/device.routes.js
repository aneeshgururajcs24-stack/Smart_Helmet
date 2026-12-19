import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { listDevices, registerDevice, deleteDevice } from "../controllers/device.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", listDevices);
router.post("/", registerDevice);
router.delete("/:id", deleteDevice);

export default router;
