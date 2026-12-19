import mongoose from "mongoose";
import { Ride } from "../models/Ride.js";

export async function listRides(req, res, next) {
  try {
    const rides = await Ride.find({ owner: req.user.id }).sort({ startedAt: -1 }).limit(100);
    return res.json({ rides: rides.map((r) => r.toPublic()) });
  } catch (err) {
    return next(err);
  }
}

export async function getRide(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "INVALID_ID", message: "Invalid ride ID." });
    }
    const ride = await Ride.findOne({ _id: req.params.id, owner: req.user.id });
    if (!ride) return res.status(404).json({ error: "NOT_FOUND", message: "Ride not found." });
    return res.json({ ride: ride.toPublic() });
  } catch (err) {
    return next(err);
  }
}

export async function createRide(req, res, next) {
  try {
    const startedAt = req.body?.startedAt ? new Date(req.body.startedAt) : new Date();
    if (Number.isNaN(startedAt.getTime())) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: "Invalid startedAt timestamp." });
    }

    const endedAt = req.body?.endedAt ? new Date(req.body.endedAt) : null;
    const distanceKm = typeof req.body?.distanceKm === "number" && Number.isFinite(req.body.distanceKm) && req.body.distanceKm >= 0
      ? req.body.distanceKm
      : null;

    const ride = await Ride.create({
      owner: req.user.id,
      deviceId: req.body?.deviceId || null,
      startedAt,
      endedAt: endedAt && !Number.isNaN(endedAt.getTime()) ? endedAt : null,
      durationSec: Math.max(0, Number(req.body?.durationSec) || 0),
      distanceKm,
      distanceSource: String(req.body?.distanceSource || "none"),
      events: Math.max(0, Number(req.body?.events) || 0),
      source: ["hardware", "timer-only", "demo"].includes(req.body?.source) ? req.body.source : "timer-only",
    });

    return res.status(201).json({ ride: ride.toPublic() });
  } catch (err) {
    return next(err);
  }
}

export async function updateRide(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "INVALID_ID", message: "Invalid ride ID." });
    }

    const updates = {};
    if (req.body?.endedAt !== undefined) updates.endedAt = new Date(req.body.endedAt);
    if (req.body?.durationSec !== undefined) updates.durationSec = Math.max(0, Number(req.body.durationSec) || 0);
    if (req.body?.distanceKm !== undefined) {
      updates.distanceKm = typeof req.body.distanceKm === "number" && req.body.distanceKm >= 0 ? req.body.distanceKm : null;
    }
    if (req.body?.distanceSource !== undefined) updates.distanceSource = String(req.body.distanceSource);
    if (req.body?.events !== undefined) updates.events = Math.max(0, Number(req.body.events) || 0);

    const ride = await Ride.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, updates, { returnDocument: "after" });
    if (!ride) return res.status(404).json({ error: "NOT_FOUND", message: "Ride not found." });
    return res.json({ ride: ride.toPublic() });
  } catch (err) {
    return next(err);
  }
}

export async function deleteRide(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "INVALID_ID", message: "Invalid ride ID." });
    }
    const deleted = await Ride.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!deleted) return res.status(404).json({ error: "NOT_FOUND", message: "Ride not found." });
    return res.json({ message: "Ride deleted." });
  } catch (err) {
    return next(err);
  }
}
