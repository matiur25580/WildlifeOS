import mongoose, { Schema, model } from "mongoose";

const auditEventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  actorUserId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true, maxlength: 100 },
  resourceType: { type: String, required: true, maxlength: 80 },
  resourceId: { type: String, default: null },
  metadata: { type: Schema.Types.Mixed, default: {} },
  occurredAt: { type: Date, default: Date.now, immutable: true }
}, { versionKey: false, timestamps: false });
auditEventSchema.index({ organizationId: 1, occurredAt: -1 });

export const AuditEvent = mongoose.models.AuditEvent ?? model("AuditEvent", auditEventSchema);
