import mongoose, { Schema, model } from "mongoose";

export const membershipRoles = ["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"] as const;
const membershipSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  role: { type: String, enum: membershipRoles, required: true },
  status: { type: String, enum: ["active", "suspended"], default: "active", index: true }
}, { timestamps: true });
membershipSchema.index({ organizationId: 1, userId: 1 }, { unique: true });

export const Membership = mongoose.models.Membership ?? model("Membership", membershipSchema);
