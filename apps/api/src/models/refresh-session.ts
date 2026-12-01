import mongoose, { Schema, model } from "mongoose";

const refreshSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  membershipId: { type: Schema.Types.ObjectId, ref: "Membership", required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: { type: Date, default: null }
}, { timestamps: true });

export const RefreshSession = mongoose.models.RefreshSession ?? model("RefreshSession", refreshSessionSchema);
