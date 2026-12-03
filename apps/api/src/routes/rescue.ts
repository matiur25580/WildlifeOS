import mongoose, { Schema } from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { AuditEvent } from "../models/audit-event.js";
import { Membership } from "../models/membership.js";
import { canReviewMonitoringEntry } from "../monitoring-review.js";
import { summarizePostReleaseMonitoring } from "../post-release-oversight.js";

const caseSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  reference: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
  speciesId: { type: Schema.Types.ObjectId, ref: "WildlifeSpecies", required: true },
  protectedAreaId: { type: Schema.Types.ObjectId, ref: "ProtectedArea", required: true },
  habitatId: { type: Schema.Types.ObjectId, ref: "WildlifeHabitat", default: null },
  reportedAt: { type: Date, required: true },
  intakeLocation: { type: String, required: true, maxlength: 300 },
  coordinates: { latitude: { type: Number, min: -90, max: 90 }, longitude: { type: Number, min: -180, max: 180 } },
  reason: { type: String, enum: ["injury", "orphaned", "conflict", "confiscation", "stranded", "other"], required: true },
  description: { type: String, required: true, maxlength: 2000 },
  status: { type: String, enum: ["reported", "assessed", "in_care", "pending_release_review", "released", "not_releasable", "closed"], default: "reported", index: true },
  assignedToUserId: { type: Schema.Types.ObjectId, default: null },
  assessment: { condition: { type: String, enum: ["stable", "guarded", "critical"] }, findings: { type: String, maxlength: 2000 }, treatmentPlan: { type: String, maxlength: 2000 }, assessedBy: Schema.Types.ObjectId, assessedAt: Date },
  careEntries: [{ careType: { type: String, enum: ["medical", "feeding", "rehabilitation", "observation", "other"], required: true }, notes: { type: String, required: true, maxlength: 2000 }, recordedBy: { type: Schema.Types.ObjectId, required: true }, recordedAt: { type: Date, default: Date.now } }],
  releaseReview: { veterinaryClearance: Boolean, independentFeeding: Boolean, normalMobility: Boolean, threatAssessmentComplete: Boolean, decision: { type: String, enum: ["approved", "rejected"] }, reviewerId: Schema.Types.ObjectId, reviewedAt: Date, notes: { type: String, maxlength: 2000 }, releaseSite: { type: String, maxlength: 300 }, releasedAt: Date },
  monitoringEntries: [{ observedAt: { type: Date, required: true }, outcome: { type: String, enum: ["healthy", "needs_follow_up", "unobserved", "deceased"], required: true }, locationNote: { type: String, maxlength: 500 }, notes: { type: String, required: true, maxlength: 2000 }, recordedBy: { type: Schema.Types.ObjectId, required: true }, review: { status: { type: String, enum: ["verified", "follow_up_required"] }, reviewerId: Schema.Types.ObjectId, reviewedAt: Date, notes: { type: String, maxlength: 2000 } } }],
  history: [{ fromStatus: String, toStatus: { type: String, required: true }, actorId: { type: Schema.Types.ObjectId, required: true }, notes: { type: String, maxlength: 2000 }, at: { type: Date, default: Date.now } }],
  followUpResolutions: [{ observationId: { type: Schema.Types.ObjectId, required: true }, disposition: { type: String, enum: ["resolved", "accepted_exception"], required: true }, rationale: { type: String, required: true, maxlength: 2000 }, reviewerId: { type: Schema.Types.ObjectId, required: true }, reviewedAt: { type: Date, required: true, default: Date.now } }],
  createdBy: { type: Schema.Types.ObjectId, required: true }
}, { timestamps: true });
caseSchema.index({ organizationId: 1, reference: 1 }, { unique: true });
caseSchema.index({ organizationId: 1, status: 1, reportedAt: -1 });
caseSchema.index({ organizationId: 1, speciesId: 1, reportedAt: -1 });
export const RescueCase = mongoose.models.WildlifeRescueCase ?? mongoose.model("WildlifeRescueCase", caseSchema);

export const rescueRouter = Router();
rescueRouter.use(authenticate);
const managers = ["owner", "admin", "conservation_manager"];
const fieldTeam = [...managers, "field_officer", "researcher"];
const readers = [...fieldTeam, "viewer"];
const intakeInput = z.object({
  reference: z.string().trim().min(2).max(40).regex(/^[a-zA-Z0-9-]+$/),
  speciesId: z.string().min(1), protectedAreaId: z.string().min(1), habitatId: z.string().optional(),
  reportedAt: z.string().datetime(), intakeLocation: z.string().trim().min(3).max(300),
  coordinates: z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }).optional(),
  reason: z.enum(["injury", "orphaned", "conflict", "confiscation", "stranded", "other"]),
  description: z.string().trim().min(5).max(2000), assignedToUserId: z.string().optional()
});
async function audit(req: any, action: string, id: string, metadata: Record<string, unknown> = {}) {
  await AuditEvent.create({ organizationId: req.auth!.org, actorUserId: req.auth!.sub, action, resourceType: "wildlife_rescue_case", resourceId: id, metadata });
}
function fail(res: any, status: number, message: string) { return res.status(status).json({ error: { message, status } }); }
async function transition(req: any, item: any, status: string, notes: string) {
  const fromStatus = item.status;
  item.status = status;
  item.history.push({ fromStatus, toStatus: status, actorId: req.auth!.sub, notes });
  await item.save();
  await audit(req, "wildlife_rescue_case.status_changed", String(item._id), { fromStatus, toStatus: status });
}

rescueRouter.get("/monitoring-oversight", asyncHandler(async (req, res) => {
  if (!readers.includes(req.auth!.role)) return fail(res, 403, "Insufficient permission");
  const organizationId = new mongoose.Types.ObjectId(req.auth!.org);
  const match = { organizationId, status: "released" };
  const [releasedCases, grouped, followUpQueue] = await Promise.all([
    RescueCase.countDocuments(match),
    RescueCase.aggregate([
      { $match: match },
      { $unwind: "$monitoringEntries" },
      { $group: { _id: null, observations: { $sum: 1 },
        pendingReview: { $sum: { $cond: [{ $eq: [{ $ifNull: ["$monitoringEntries.review.status", null] }, null] }, 1, 0] } },
        verified: { $sum: { $cond: [{ $eq: ["$monitoringEntries.review.status", "verified"] }, 1, 0] } },
        followUpRequired: { $sum: { $cond: [{ $eq: ["$monitoringEntries.review.status", "follow_up_required"] }, 1, 0] } },
        healthy: { $sum: { $cond: [{ $eq: ["$monitoringEntries.outcome", "healthy"] }, 1, 0] } },
        needsFollowUp: { $sum: { $cond: [{ $eq: ["$monitoringEntries.outcome", "needs_follow_up"] }, 1, 0] } },
        unobserved: { $sum: { $cond: [{ $eq: ["$monitoringEntries.outcome", "unobserved"] }, 1, 0] } },
        deceased: { $sum: { $cond: [{ $eq: ["$monitoringEntries.outcome", "deceased"] }, 1, 0] } }
      } }
    ]),
    RescueCase.aggregate([
      { $match: match },
      { $unwind: "$monitoringEntries" },
      { $match: { "monitoringEntries.review.status": "follow_up_required" } },
      { $project: { _id: 0, caseId: "$_id", reference: 1, speciesId: 1, observationId: "$monitoringEntries._id", observedAt: "$monitoringEntries.observedAt", outcome: "$monitoringEntries.outcome", notes: "$monitoringEntries.notes", reviewerNotes: "$monitoringEntries.review.notes" } },
      { $sort: { observedAt: 1, caseId: 1 } },
      { $limit: 50 }
    ])
  ]);
  const counts = grouped[0] ?? {};
  res.json({ data: { asOf: new Date().toISOString(), metrics: summarizePostReleaseMonitoring({ releasedCases, observations: counts.observations ?? 0, pendingReview: counts.pendingReview ?? 0, verified: counts.verified ?? 0, followUpRequired: counts.followUpRequired ?? 0, healthy: counts.healthy ?? 0, needsFollowUp: counts.needsFollowUp ?? 0, unobserved: counts.unobserved ?? 0, deceased: counts.deceased ?? 0 }), followUpQueue } });
}));

rescueRouter.get("/", asyncHandler(async (req, res) => {
  if (!readers.includes(req.auth!.role)) return fail(res, 403, "Insufficient permission");
  const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const filter: any = { organizationId: req.auth!.org };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.speciesId) filter.speciesId = req.query.speciesId;
  const [data, total] = await Promise.all([RescueCase.find(filter).sort({ reportedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), RescueCase.countDocuments(filter)]);
  res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));
rescueRouter.post("/", asyncHandler(async (req, res) => {
  if (!fieldTeam.includes(req.auth!.role)) return fail(res, 403, "Insufficient permission");
  const parsed = intakeInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { message: "Invalid rescue intake", issues: parsed.error.flatten(), status: 400 } });
  const org = req.auth!.org, p = parsed.data;
  const [species, area, habitat, assignee] = await Promise.all([
    mongoose.model("WildlifeSpecies").findOne({ _id: p.speciesId, organizationId: org }).select("_id").lean(),
    mongoose.model("ProtectedArea").findOne({ _id: p.protectedAreaId, organizationId: org }).select("_id").lean(),
    p.habitatId ? mongoose.model("WildlifeHabitat").findOne({ _id: p.habitatId, organizationId: org }).select("_id protectedAreaId").lean<any>() : Promise.resolve(null),
    p.assignedToUserId ? Membership.findOne({ organizationId: org, userId: p.assignedToUserId, status: "active", role: { $in: fieldTeam } }).select("_id").lean() : Promise.resolve(true)
  ]);
  if (!species || !area || (p.habitatId && (!habitat || String((habitat as any).protectedAreaId) !== String((area as any)._id))) || !assignee) return fail(res, 404, "Species, protected area, matching habitat or eligible assignee not found in this organization");
  const item = await RescueCase.create({ ...p, reference: p.reference.toUpperCase(), reportedAt: new Date(p.reportedAt), speciesId: (species as any)._id, protectedAreaId: (area as any)._id, habitatId: habitat ? (habitat as any)._id : null, assignedToUserId: p.assignedToUserId ?? null, organizationId: org, createdBy: req.auth!.sub });
  await audit(req, "wildlife_rescue_case.created", String(item._id), { reference: item.reference, reason: item.reason });
  res.status(201).json({ data: item });
}));
rescueRouter.patch("/:id/assessment", asyncHandler(async (req, res) => {
  if (!managers.includes(req.auth!.role)) return fail(res, 403, "Only conservation managers can record clinical assessment");
  const p = z.object({ condition: z.enum(["stable", "guarded", "critical"]), findings: z.string().trim().min(5).max(2000), treatmentPlan: z.string().trim().min(5).max(2000) }).safeParse(req.body);
  if (!p.success) return fail(res, 400, "Condition, findings and treatment plan are required");
  const item = await RescueCase.findOne({ _id: req.params.id, organizationId: req.auth!.org });
  if (!item) return fail(res, 404, "Rescue case not found");
  if (item.status !== "reported") return fail(res, 409, "Only newly reported cases can be assessed");
  item.assessment = { ...p.data, assessedBy: req.auth!.sub, assessedAt: new Date() } as any;
  await transition(req, item, "assessed", "Initial rehabilitation assessment recorded");
  res.json({ data: item });
}));
rescueRouter.patch("/:id/care", asyncHandler(async (req, res) => {
  if (!fieldTeam.includes(req.auth!.role)) return fail(res, 403, "Insufficient permission");
  const p = z.object({ careType: z.enum(["medical", "feeding", "rehabilitation", "observation", "other"]), notes: z.string().trim().min(5).max(2000) }).safeParse(req.body);
  if (!p.success) return fail(res, 400, "Care type and meaningful notes are required");
  const item = await RescueCase.findOne({ _id: req.params.id, organizationId: req.auth!.org });
  if (!item) return fail(res, 404, "Rescue case not found");
  if (!["assessed", "in_care"].includes(item.status)) return fail(res, 409, "Case must be assessed before care can be recorded");
  item.careEntries.push({ ...p.data, recordedBy: req.auth!.sub, recordedAt: new Date() } as any);
  if (item.status === "assessed") { item.history.push({ fromStatus: "assessed", toStatus: "in_care", actorId: req.auth!.sub, notes: "Care commenced" } as any); item.status = "in_care"; }
  await item.save();
  await audit(req, "wildlife_rescue_case.care_recorded", String(item._id), { careType: p.data.careType });
  res.status(201).json({ data: item });
}));
rescueRouter.post("/:id/release-review", asyncHandler(async (req, res) => {
  if (!managers.includes(req.auth!.role)) return fail(res, 403, "Only conservation managers can submit release reviews");
  const p = z.object({ veterinaryClearance: z.literal(true), independentFeeding: z.literal(true), normalMobility: z.literal(true), threatAssessmentComplete: z.literal(true), releaseSite: z.string().trim().min(3).max(300), notes: z.string().trim().min(5).max(2000) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: { message: "All four release-readiness checks, a release site and review notes are required", issues: p.error.flatten(), status: 400 } });
  const item = await RescueCase.findOne({ _id: req.params.id, organizationId: req.auth!.org });
  if (!item) return fail(res, 404, "Rescue case not found");
  if (item.status !== "in_care" || !item.assessment || item.assessment.condition !== "stable" || item.careEntries.length === 0) return fail(res, 409, "A stable assessment and at least one care record are required before release review");
  item.releaseReview = { ...p.data, decision: undefined, reviewerId: undefined, reviewedAt: undefined } as any;
  await transition(req, item, "pending_release_review", p.data.notes);
  res.status(201).json({ data: item });
}));
rescueRouter.patch("/:id/release-decision", asyncHandler(async (req, res) => {
  if (!managers.includes(req.auth!.role)) return fail(res, 403, "Only conservation managers can decide release");
  const p = z.object({ decision: z.enum(["approved", "rejected"]), notes: z.string().trim().min(5).max(2000), releasedAt: z.string().datetime().optional() }).safeParse(req.body);
  if (!p.success) return fail(res, 400, "A release decision and reasoned notes are required");
  const item = await RescueCase.findOne({ _id: req.params.id, organizationId: req.auth!.org });
  if (!item) return fail(res, 404, "Rescue case not found");
  if (item.status !== "pending_release_review" || !item.releaseReview) return fail(res, 409, "No release review is awaiting a decision");
  if (p.data.decision === "approved" && !p.data.releasedAt) return fail(res, 400, "Approved release requires the actual release date");
  item.releaseReview.decision = p.data.decision;
  item.releaseReview.reviewerId = req.auth!.sub as any;
  item.releaseReview.reviewedAt = new Date();
  item.releaseReview.notes = p.data.notes;
  if (p.data.decision === "approved") item.releaseReview.releasedAt = new Date(p.data.releasedAt!);
  await transition(req, item, p.data.decision === "approved" ? "released" : "not_releasable", p.data.notes);
  res.json({ data: item });
}));
rescueRouter.post("/:id/monitoring", asyncHandler(async (req, res) => {
  if (!fieldTeam.includes(req.auth!.role)) return fail(res, 403, "Insufficient permission");
  const p = z.object({ observedAt: z.string().datetime(), outcome: z.enum(["healthy", "needs_follow_up", "unobserved", "deceased"]), locationNote: z.string().max(500).optional(), notes: z.string().trim().min(5).max(2000) }).safeParse(req.body);
  if (!p.success) return fail(res, 400, "Monitoring date, outcome and notes are required");
  const item = await RescueCase.findOne({ _id: req.params.id, organizationId: req.auth!.org });
  if (!item) return fail(res, 404, "Rescue case not found");
  if (item.status !== "released") return fail(res, 409, "Post-release monitoring is only available after an approved release");
  item.monitoringEntries.push({ ...p.data, observedAt: new Date(p.data.observedAt), recordedBy: req.auth!.sub } as any);
  await item.save();
  await audit(req, "wildlife_rescue_case.post_release_monitoring_recorded", String(item._id), { outcome: p.data.outcome });
  res.status(201).json({ data: item });
}));
rescueRouter.patch("/:id/monitoring/:entryId/review", asyncHandler(async (req, res) => {
  if (!managers.includes(req.auth!.role)) return fail(res, 403, "Only conservation managers can review post-release monitoring");
  const p = z.object({ decision: z.enum(["verified", "follow_up_required"]), notes: z.string().trim().min(5).max(2000) }).safeParse(req.body);
  if (!p.success) return fail(res, 400, "A monitoring review decision and reasoned notes are required");
  const item = await RescueCase.findOne({ _id: req.params.id, organizationId: req.auth!.org, status: "released" });
  if (!item) return fail(res, 404, "Released rescue case not found");
  const entry = item.monitoringEntries.id(req.params.entryId);
  if (!entry) return fail(res, 404, "Post-release monitoring entry not found");
  if (String(entry.recordedBy) === String(req.auth!.sub)) return fail(res, 403, "Monitoring reviewers must be independent of the field observer");
  if (!canReviewMonitoringEntry({ recordedBy: String(entry.recordedBy), reviewerId: String(req.auth!.sub), existingDecision: entry.review?.status })) return fail(res, 409, "This monitoring entry has already been reviewed");
  const reviewedAt = new Date();
  const updated = await RescueCase.findOneAndUpdate(
    { _id: item._id, organizationId: req.auth!.org, status: "released", monitoringEntries: { $elemMatch: { _id: req.params.entryId, recordedBy: { $ne: req.auth!.sub }, "review.status": { $exists: false } } } },
    { $set: { "monitoringEntries.$.review": { status: p.data.decision, reviewerId: req.auth!.sub, reviewedAt, notes: p.data.notes } } },
    { new: true, runValidators: true }
  );
  if (!updated) return fail(res, 409, "Monitoring entry changed or was reviewed by another manager; refresh and retry");
  await audit(req, "wildlife_rescue_case.post_release_monitoring_reviewed", String(item._id), { entryId: req.params.entryId, decision: p.data.decision });
  res.json({ data: updated });
}));
rescueRouter.get("/:id/history", asyncHandler(async (req, res) => {
  if (!readers.includes(req.auth!.role)) return fail(res, 403, "Insufficient permission");
  const item = await RescueCase.findOne({ _id: req.params.id, organizationId: req.auth!.org }).select("reference history careEntries monitoringEntries releaseReview").lean();
  if (!item) return fail(res, 404, "Rescue case not found");
  res.json({ data: item });
}));
