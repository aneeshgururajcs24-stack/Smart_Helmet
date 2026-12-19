import mongoose from "mongoose";

const emergencyContactSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    phone: { type: String, required: true, trim: true },
    relation: { type: String, trim: true, default: "Other", maxlength: 40 },
    priority: { type: Number, min: 1, max: 5, default: 1 },
    consent: { type: Boolean, required: true },
  },
  { timestamps: true },
);

emergencyContactSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    phone: this.phone,
    relation: this.relation,
    priority: this.priority,
    consent: this.consent,
    createdAt: this.createdAt,
  };
};

export const EmergencyContact = mongoose.model("EmergencyContact", emergencyContactSchema);
