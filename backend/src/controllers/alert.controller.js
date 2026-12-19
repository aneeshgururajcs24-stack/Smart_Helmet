import mongoose from "mongoose";
import { Alert } from "../models/Alert.js";
import { EmergencyContact } from "../models/EmergencyContact.js";
import { dispatchEmergencyNotifications } from "../services/notification.service.js";

export async function listAlerts(req, res, next) {
  try {
    const alerts = await Alert.find({ owner: req.user.id }).sort({ occurredAt: -1 }).limit(100);
    return res.json({ alerts: alerts.map((a) => a.toPublic()) });
  } catch (err) {
    return next(err);
  }
}

export async function getAlert(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "INVALID_ID", message: "Invalid alert ID." });
    }
    const alert = await Alert.findOne({ _id: req.params.id, owner: req.user.id });
    if (!alert) return res.status(404).json({ error: "NOT_FOUND", message: "Alert not found." });
    return res.json({ alert: alert.toPublic() });
  } catch (err) {
    return next(err);
  }
}

export async function createAlert(req, res, next) {
  try {
    const type = req.body?.type;
    if (!["ACCIDENT_SUSPECTED", "SOS"].includes(type)) {
      return res.status(400).json({ error: "VALIDATION_ERROR", message: "Alert type must be ACCIDENT_SUSPECTED or SOS." });
    }

    const eventId = String(req.body?.eventId || `evt-${Date.now()}`).trim();
    const idempotencyKey = String(req.headers["idempotency-key"] || eventId).trim();

    // Return existing alert if the same emergency was already submitted (prevents duplicate SMS)
    const existing = await Alert.findOne({ owner: req.user.id, idempotencyKey });
    if (existing) {
      return res.status(200).json({ alert: existing.toPublic(), duplicate: true });
    }

    const outcome = req.body?.outcome === "cancelled" ? "cancelled" : "accepted";
    const occurredAt = req.body?.occurredAt ? new Date(req.body.occurredAt) : new Date();

    let notifications = [];
    if (outcome === "accepted") {
      const contacts = await EmergencyContact.find({ owner: req.user.id }).sort({ priority: 1 });
      notifications = await dispatchEmergencyNotifications({ contacts });
    }

    const loc = req.body?.location;
    const alert = await Alert.create({
      owner: req.user.id,
      eventId,
      idempotencyKey,
      deviceId: req.body?.deviceId || null,
      type,
      trigger: String(req.body?.trigger || "manual-sos"),
      occurredAt: Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
      outcome,
      sensorSnapshot: {
        resultantG: typeof req.body?.sensorSnapshot?.resultantG === "number" ? req.body.sensorSnapshot.resultantG : null,
      },
      location: loc && typeof loc.latitude === "number" && typeof loc.longitude === "number"
        ? {
            source: loc.source || null,
            latitude: loc.latitude,
            longitude: loc.longitude,
            accuracyM: typeof loc.accuracyM === "number" ? loc.accuracyM : null,
            capturedAt: loc.capturedAt ? new Date(loc.capturedAt) : new Date(),
          }
        : undefined,
      notifications,
    });

    return res.status(201).json({ alert: alert.toPublic() });
  } catch (err) {
    return next(err);
  }
}
