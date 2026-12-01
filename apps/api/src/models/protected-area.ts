import mongoose, { Schema, model } from "mongoose";

const protectedAreaSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 32 },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  designation: { type: String, enum: ["national_park", "wildlife_sanctuary", "reserve", "community_conserved", "other"], required: true },
  country: { type: String, required: true, trim: true, maxlength: 100 },
  region: { type: String, trim: true, maxlength: 120, default: "" },
  areaHectares: { type: Number, min: 0, default: null },
  establishedAt: { type: Date, default: null },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  status: { type: String, enum: ["planning", "active", "monitoring", "inactive"], default: "planning", index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });
protectedAreaSchema.index({ organizationId: 1, code: 1 }, { unique: true });
protectedAreaSchema.index({ organizationId: 1, status: 1, createdAt: -1 });
protectedAreaSchema.index({ organizationId: 1, name: "text", code: "text", country: "text", region: "text" });

export const ProtectedArea = mongoose.models.ProtectedArea ?? model("ProtectedArea", protectedAreaSchema);
