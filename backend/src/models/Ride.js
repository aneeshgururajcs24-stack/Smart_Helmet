import mongoose from "mongoose";

const rideSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deviceId: { type: String, trim: true, default: null },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, default: null },
    durationSec: { type: Number, min: 0, default: 0 },
    // Null when no reliable GPS samples were collected — never invented
    distanceKm: { type: Number, min: 0, default: null },
    distanceSource: { type: String, default: "none" },
    events: { type: Number, min: 0, default: 0 },
    source: { type: String, enum: ["hardware", "timer-only", "demo"], default: "timer-only" },
  },
  { timestamps: true },
);

rideSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    deviceId: this.deviceId,
    startedAt: this.startedAt.toISOString(),
    endedAt: this.endedAt ? this.endedAt.toISOString() : null,
    durationSec: this.durationSec,
    distanceKm: this.distanceKm,
    distanceSource: this.distanceSource,
    events: this.events,
    source: this.source,
    syncStatus: "synced",
  };
};

export const Ride = mongoose.model("Ride", rideSchema);
