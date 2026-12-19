import mongoose from "mongoose";

const deviceSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deviceId: { type: String, required: true, trim: true, maxlength: 64 },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    bleAddress: { type: String, trim: true, default: null },
    firmwareVersion: { type: String, trim: true, default: null },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

deviceSchema.index({ owner: 1, deviceId: 1 }, { unique: true });

deviceSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    deviceId: this.deviceId,
    name: this.name,
    bleAddress: this.bleAddress,
    firmwareVersion: this.firmwareVersion,
    lastSeenAt: this.lastSeenAt,
  };
};

export const Device = mongoose.model("Device", deviceSchema);
