import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { listContacts, createContact, updateContact, deleteContact } from "../controllers/contact.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", listContacts);
router.post("/", createContact);
router.patch("/:id", updateContact);
router.delete("/:id", deleteContact);

export default router;
