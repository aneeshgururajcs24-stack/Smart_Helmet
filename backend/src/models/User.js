import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 20,
    },
    userIdLower: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    refreshTokenHash: {
      type: String,
      default: null,
      select: false,
    },
  },
  { timestamps: true },
);

// Always return a safe public object — never expose passwordHash or refreshTokenHash
userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    userId: this.userId,
    name: this.name,
    email: this.email,
    phone: this.phone,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model("User", userSchema);
