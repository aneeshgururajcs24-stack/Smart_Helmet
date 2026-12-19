import mongoose from "mongoose";
import { EmergencyContact } from "../models/EmergencyContact.js";

const MAX_CONTACTS = 5;

function validateContactInput({ name, phone, priority, consent }, { partial = false } = {}) {
  if (!partial || name !== undefined) {
    const v = String(name || "").trim();
    if (v.length < 2 || v.length > 60) return "Contact name must be 2–60 characters.";
  }
  if (!partial || phone !== undefined) {
    const v = String(phone || "").replace(/[\s-]/g, "");
    if (!/^\+[1-9][0-9]{7,14}$/.test(v)) return "Phone must include country code, e.g. +919876543210.";
  }
  if (priority !== undefined && (Number(priority) < 1 || Number(priority) > 5)) {
    return "Priority must be between 1 and 5.";
  }
  if (!partial && consent !== true) {
    return "Confirm that this contact has consented to receive emergency messages.";
  }
  return null;
}

export async function listContacts(req, res, next) {
  try {
    const contacts = await EmergencyContact.find({ owner: req.user.id }).sort({ priority: 1, createdAt: 1 });
    return res.json({ contacts: contacts.map((c) => c.toPublic()) });
  } catch (err) {
    return next(err);
  }
}

export async function createContact(req, res, next) {
  try {
    const count = await EmergencyContact.countDocuments({ owner: req.user.id });
    if (count >= MAX_CONTACTS) {
      return res.status(400).json({ error: "MAX_CONTACTS", message: `You can add at most ${MAX_CONTACTS} emergency contacts.` });
    }

    const err = validateContactInput(req.body || {});
    if (err) return res.status(400).json({ error: "VALIDATION_ERROR", message: err });

    const contact = await EmergencyContact.create({
      owner: req.user.id,
      name: req.body.name.trim(),
      phone: req.body.phone.replace(/[\s-]/g, ""),
      relation: String(req.body.relation || "Other").trim().slice(0, 40),
      priority: Number(req.body.priority) || count + 1,
      consent: true,
    });

    return res.status(201).json({ contact: contact.toPublic() });
  } catch (error) {
    return next(error);
  }
}

export async function updateContact(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "INVALID_ID", message: "Invalid contact ID." });
    }

    const err = validateContactInput(req.body || {}, { partial: true });
    if (err) return res.status(400).json({ error: "VALIDATION_ERROR", message: err });

    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name.trim();
    if (req.body.phone !== undefined) updates.phone = req.body.phone.replace(/[\s-]/g, "");
    if (req.body.relation !== undefined) updates.relation = String(req.body.relation).trim().slice(0, 40);
    if (req.body.priority !== undefined) updates.priority = Number(req.body.priority);
    if (req.body.consent !== undefined) updates.consent = Boolean(req.body.consent);

    const contact = await EmergencyContact.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      updates,
      { returnDocument: "after" },
    );

    if (!contact) return res.status(404).json({ error: "NOT_FOUND", message: "Contact not found." });
    return res.json({ contact: contact.toPublic() });
  } catch (error) {
    return next(error);
  }
}

export async function deleteContact(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "INVALID_ID", message: "Invalid contact ID." });
    }

    const deleted = await EmergencyContact.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!deleted) return res.status(404).json({ error: "NOT_FOUND", message: "Contact not found." });
    return res.json({ message: "Contact deleted." });
  } catch (error) {
    return next(error);
  }
}
