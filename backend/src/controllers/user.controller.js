import { User } from "../models/User.js";

export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "NOT_FOUND", message: "User not found." });
    }
    return res.json({ user: user.toPublic() });
  } catch (err) {
    return next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const updates = {};

    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (name.length < 2 || name.length > 60) {
        return res.status(400).json({ error: "VALIDATION_ERROR", message: "Full name must be 2–60 characters." });
      }
      updates.name = name;
    }

    if (req.body?.email !== undefined) {
      const email = String(req.body.email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        return res.status(400).json({ error: "VALIDATION_ERROR", message: "Enter a valid email address." });
      }
      updates.email = email;
    }

    if (req.body?.phone !== undefined) {
      const phone = String(req.body.phone).replace(/[\s-]/g, "");
      if (!/^\+[1-9][0-9]{7,14}$/.test(phone)) {
        return res.status(400).json({ error: "VALIDATION_ERROR", message: "Phone must include country code, e.g. +919876543210." });
      }
      updates.phone = phone;
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { returnDocument: "after" });
    if (!user) {
      return res.status(404).json({ error: "NOT_FOUND", message: "User not found." });
    }
    return res.json({ user: user.toPublic() });
  } catch (err) {
    return next(err);
  }
}
