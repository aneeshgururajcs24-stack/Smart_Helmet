import mongoose from "mongoose";
import { Device } from "../models/Device.js";

export async function listDevices(req, res, next) {
  try {
    const devices = await Device.find({ owner: req.user.id }).sort({ lastSeenAt: -1 });
    return res.json({ devices: devices.map((d) => d.toPublic()) });
  } catch (err) {
    return next(err);
  }
}

export async function registerDevice(req, res, next) {
  try {
    const deviceId = String(req.body?.deviceId || "").trim();
    const name = String(req.body?.name || "").trim();
    if (!deviceId || !name) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: "deviceId and name are required." });
    }

    const device = await Device.findOneAndUpdate(
      { owner: req.user.id, deviceId },
      {
        name,
        bleAddress: req.body.bleAddress || null,
        firmwareVersion: req.body.firmwareVersion || null,
        lastSeenAt: new Date(),
      },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true },
    );

    return res.status(201).json({ device: device.toPublic() });
  } catch (err) {
    return next(err);
  }
}

export async function deleteDevice(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "INVALID_ID", message: "Invalid device ID." });
    }
    const deleted = await Device.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!deleted) return res.status(404).json({ error: "NOT_FOUND", message: "Device not found." });
    return res.json({ message: "Device removed." });
  } catch (err) {
    return next(err);
  }
}
