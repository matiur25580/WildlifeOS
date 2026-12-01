import mongoose, { Schema, model } from "mongoose";

const organizationSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, lowercase: true, trim: true, unique: true, maxlength: 64 },
  status: { type: String, enum: ["active", "suspended"], default: "active", index: true }
}, { timestamps: true });

export const Organization = mongoose.models.Organization ?? model("Organization", organizationSchema);
