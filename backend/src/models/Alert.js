import mongoose from "mongoose";

const notificationAttemptSchema = new mongoose.Schema(
  {
    contactId: { type: String, required: true },
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "queued", "sent", "delivered", "failed", "provider_not_configured"],
      default: "pending",
    },
    providerRef: { type: String, default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const alertSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    eventId: { type: String, required: true, trim: true },
    idempotencyKey: { type: String, required: true, trim: true },
    deviceId: { type: String, trim: true, default: null },
    type: { type: String, enum: ["ACCIDENT_SUSPECTED", "SOS"], required: true },
    trigger: { type: String, default: "manual-sos" },
    occurredAt: { type: Date, required: true },
    outcome: { type: String, enum: ["accepted", "cancelled"], default: "accepted" },
    sensorSnapshot: {
      resultantG: { type: Number, default: null },
    },
    location: {
      source: { type: String, default: null },
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      accuracyM: { type: Number, default: null },
      capturedAt: { type: Date, default: null },
    },
    notifications: { type: [notificationAttemptSchema], default: [] },
  },
  { timestamps: true },
);

// Prevents duplicate emergency submissions if the app retries on poor network
alertSchema.index({ owner: 1, idempotencyKey: 1 }, { unique: true });

alertSchema.methods.toPublic = function toPublic() {
  return {
    alertId: this._id.toString(),
    eventId: this.eventId,
    deviceId: this.deviceId,
    type: this.type,
    trigger: this.trigger,
    occurredAt: this.occurredAt.toISOString(),
    outcome: this.outcome,
    sensorSnapshot: this.sensorSnapshot,
    location: this.location?.latitude != null ? this.location : null,
    notifications: this.notifications,
    acceptedAt: this.createdAt.toISOString(),
  };
};

export const Alert = mongoose.model("Alert", alertSchema);
