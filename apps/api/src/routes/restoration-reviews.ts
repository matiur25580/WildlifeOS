import mongoose, { Schema } from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { AuditEvent } from "../models/audit-event.js";
import { canReviewRestorationOutcome, evaluateRestorationOutcome, isSafeRestorationEvidenceReference } from "../restoration-review.js";

const Restoration = mongoose.model<any>("HabitatRestoration");
const reviewSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  restorationId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  proposerId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  sourceCreatorId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  sourceAssigneeId: { type: Schema.Types.ObjectId, default: null },
  summary: { type: String, required: true, maxlength: 3000 },
  evidenceReferences: { type: [String], default: [] },
  sourceSnapshot: { type: Schema.Types.Mixed, required: true },
  snapshotHistory: [{ version: { type: Number, required: true }, snapshot: { type: Schema.Types.Mixed, required: true }, createdAt: { type: Date, required: true } }],
  metrics: { type: Schema.Types.Mixed, required: true },
  status: { type: String, enum: ["proposed", "returned_for_correction", "approved"], default: "proposed" },
  version: { type: Number, required: true, default: 1 },
  reviewerId: { type: Schema.Types.ObjectId, default: null },
  reviewedAt: { type: Date, default: null },
  decisionRationale: { type: String, default: "", maxlength: 2000 },
  createdAt: { type: Date, default: Date.now, immutable: true },
  updatedAt: { type: Date, default: Date.now }
}, { versionKey: false });
reviewSchema.index({ organizationId: 1, restorationId: 1 }, { unique: true });
reviewSchema.index({ organizationId: 1, status: 1, updatedAt: -1 });
const RestorationOutcomeReview = mongoose.models.RestorationOutcomeReview ?? mongoose.model("RestorationOutcomeReview", reviewSchema);
const eventSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  reviewId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  sequence: { type: Number, required: true, immutable: true },
  action: { type: String, enum: ["proposed", "resubmitted", "approved", "returned_for_correction"], required: true, immutable: true },
  actorId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  rationale: { type: String, required: true, maxlength: 2000, immutable: true },
  occurredAt: { type: Date, required: true, immutable: true }
}, { versionKey: false, timestamps: false });
eventSchema.index({ organizationId: 1, reviewId: 1, sequence: 1 }, { unique: true });
const RestorationOutcomeReviewEvent = mongoose.models.RestorationOutcomeReviewEvent ?? mongoose.model("RestorationOutcomeReviewEvent", eventSchema);

export const restorationReviewsRouter = Router();
restorationReviewsRouter.use(authenticate);
const managers = ["owner", "admin", "conservation_manager"];
const submitters = [...managers, "field_officer"];
const oid = (value: string) => mongoose.isValidObjectId(value);
const org = (req: any) => new mongoose.Types.ObjectId(req.auth!.org);
const actor = (req: any) => new mongoose.Types.ObjectId(req.auth!.sub);
function fail(res: any, status: number, message: string) { return res.status(status).json({ error: { message, status } }); }
function sourceSnapshot(item: any) {
  return {
    restorationId: String(item._id), sourceVersion: item.__v ?? 0, status: item.status,
    projectId: String(item.projectId), protectedAreaId: String(item.protectedAreaId),
    habitatId: item.habitatId ? String(item.habitatId) : null,
    intervention: item.intervention, title: item.title,
    targetAreaHectares: item.targetAreaHectares ?? null, actualAreaHectares: item.actualAreaHectares ?? null,
    targetPlants: item.targetPlants ?? null, actualPlants: item.actualPlants ?? null,
    outcomeNotes: item.outcomeNotes ?? "", createdBy: String(item.createdBy),
    assignedToUserId: item.assignedToUserId ? String(item.assignedToUserId) : null,
    updatedAt: item.updatedAt ? new Date(item.updatedAt).toISOString() : null
  };
}
async function writeAudit(req: any, action: string, id: string, session: mongoose.ClientSession, metadata: Record<string, unknown> = {}) {
  await AuditEvent.create([{ organizationId: org(req), actorUserId: actor(req), action, resourceType: "restoration_outcome_review", resourceId: id, metadata }], { session });
}
const evidenceList = z.array(z.string().trim().min(1).max(512)).max(20).default([]);
function evidenceValid(values: string[]) { return values.every(isSafeRestorationEvidenceReference); }

restorationReviewsRouter.get("/", asyncHandler(async (req, res) => {
  if (!["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"].includes(req.auth!.role)) return fail(res, 403, "Insufficient permission");
  const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const filter: any = { organizationId: org(req) };
  if (["proposed", "returned_for_correction", "approved"].includes(String(req.query.status))) filter.status = String(req.query.status);
  const [data, total] = await Promise.all([
    RestorationOutcomeReview.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    RestorationOutcomeReview.countDocuments(filter)
  ]);
  res.json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));
restorationReviewsRouter.get("/:id", asyncHandler(async (req, res) => {
  if (!oid(String(req.params.id))) return fail(res, 400, "Invalid review id");
  const item: any = await RestorationOutcomeReview.findOne({ _id: req.params.id, organizationId: org(req) }).lean();
  if (!item) return fail(res, 404, "Restoration outcome review not found");
  const events = await RestorationOutcomeReviewEvent.find({ reviewId: item._id, organizationId: org(req) }).sort({ sequence: 1 }).limit(100).lean();
  res.json({ data: item, events });
}));
restorationReviewsRouter.post("/restoration/:restorationId/proposals", asyncHandler(async (req, res) => {
  if (!submitters.includes(req.auth!.role)) return fail(res, 403, "Insufficient permission");
  if (!oid(String(req.params.restorationId))) return fail(res, 400, "Invalid restoration id");
  const parsed = z.object({ summary: z.string().trim().min(20).max(3000), evidenceReferences: evidenceList }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { message: "A substantive outcome summary is required", issues: parsed.error.flatten(), status: 400 } });
  if (!evidenceValid(parsed.data.evidenceReferences)) return fail(res, 400, "Evidence references must be safe vault://, s3:// or gs:// identifiers");
  const session = await mongoose.startSession();
  try {
    let created: any;
    await session.withTransaction(async () => {
      const source: any = await Restoration.findOne({ _id: req.params.restorationId, organizationId: org(req) }).session(session).lean();
      if (!source) throw Object.assign(new Error("Restoration work not found"), { status: 404 });
      const eligibility = evaluateRestorationOutcome(source);
      if (!eligibility.eligible) throw Object.assign(new Error(eligibility.reason), { status: 409 });
      const snapshot = sourceSnapshot(source);
      [created] = await RestorationOutcomeReview.create([{
        organizationId: org(req), restorationId: source._id, proposerId: actor(req), sourceCreatorId: source.createdBy,
        sourceAssigneeId: source.assignedToUserId ?? null, summary: parsed.data.summary,
        evidenceReferences: parsed.data.evidenceReferences, sourceSnapshot: snapshot,
        snapshotHistory: [{ version: 1, snapshot, createdAt: new Date() }], metrics: eligibility.metrics,
        status: "proposed", version: 1
      }], { session });
      await RestorationOutcomeReviewEvent.create([{ organizationId: org(req), reviewId: created._id, sequence: 1, action: "proposed", actorId: actor(req), rationale: parsed.data.summary, occurredAt: new Date() }], { session });
      await writeAudit(req, "restoration_outcome_review.proposed", String(created._id), session, { restorationId: String(source._id) });
    });
    res.status(201).json({ data: created });
  } catch (error: any) {
    if (error.status) return fail(res, error.status, error.message);
    if (error.code === 11000) return fail(res, 409, "An outcome review already exists for this restoration item");
    throw error;
  } finally { await session.endSession(); }
}));
restorationReviewsRouter.patch("/:id/decision", asyncHandler(async (req, res) => {
  if (!managers.includes(req.auth!.role)) return fail(res, 403, "Only conservation managers can decide outcome reviews");
  if (!oid(String(req.params.id))) return fail(res, 400, "Invalid review id");
  const parsed = z.object({ decision: z.enum(["approved", "returned_for_correction"]), rationale: z.string().trim().min(20).max(2000), expectedVersion: z.number().int().min(1) }).strict().safeParse(req.body);
  if (!parsed.success) return fail(res, 400, "Decision, substantive rationale and expected version are required");
  const existing: any = await RestorationOutcomeReview.findOne({ _id: req.params.id, organizationId: org(req) }).lean();
  if (!existing) return fail(res, 404, "Restoration outcome review not found");
  if (existing.status !== "proposed" || existing.version !== parsed.data.expectedVersion) return fail(res, 409, "Review state changed; refresh before deciding");
  if (!canReviewRestorationOutcome({ proposerId: String(existing.proposerId), creatorId: String(existing.sourceCreatorId), assigneeId: existing.sourceAssigneeId ? String(existing.sourceAssigneeId) : null, reviewerId: String(req.auth!.sub) })) return fail(res, 403, "Reviewer must be independent of proposer, source creator and assigned field member");
  const session = await mongoose.startSession();
  try {
    let updated: any;
    await session.withTransaction(async () => {
      const source: any = await Restoration.findOne({ _id: existing.restorationId, organizationId: org(req) }).session(session).lean();
      if (!source) throw Object.assign(new Error("Restoration work not found"), { status: 404 });
      const eligibility = evaluateRestorationOutcome(source);
      if (!eligibility.eligible || JSON.stringify(sourceSnapshot(source)) !== JSON.stringify(existing.sourceSnapshot)) throw Object.assign(new Error("Restoration source changed or is no longer eligible; resubmit with a fresh snapshot"), { status: 409 });
      const nextStatus = parsed.data.decision;
      updated = await RestorationOutcomeReview.findOneAndUpdate(
        { _id: existing._id, organizationId: org(req), status: "proposed", version: parsed.data.expectedVersion },
        { $set: { status: nextStatus, reviewerId: actor(req), reviewedAt: new Date(), decisionRationale: parsed.data.rationale, updatedAt: new Date() }, $inc: { version: 1 } },
        { new: true, runValidators: true, session }
      );
      if (!updated) throw Object.assign(new Error("Review changed; refresh and retry"), { status: 409 });
      await RestorationOutcomeReviewEvent.create([{ organizationId: org(req), reviewId: existing._id, sequence: updated.version, action: nextStatus, actorId: actor(req), rationale: parsed.data.rationale, occurredAt: new Date() }], { session });
      await writeAudit(req, "restoration_outcome_review." + nextStatus, String(existing._id), session, { restorationId: String(existing.restorationId) });
    });
    res.json({ data: updated });
  } catch (error: any) { if (error.status) return fail(res, error.status, error.message); throw error; }
  finally { await session.endSession(); }
}));
restorationReviewsRouter.patch("/:id/resubmit", asyncHandler(async (req, res) => {
  if (!oid(String(req.params.id))) return fail(res, 400, "Invalid review id");
  const parsed = z.object({ summary: z.string().trim().min(20).max(3000), evidenceReferences: evidenceList, expectedVersion: z.number().int().min(1) }).strict().safeParse(req.body);
  if (!parsed.success) return fail(res, 400, "Summary, evidence references and expected version are required");
  if (!evidenceValid(parsed.data.evidenceReferences)) return fail(res, 400, "Evidence references must be safe vault://, s3:// or gs:// identifiers");
  const existing: any = await RestorationOutcomeReview.findOne({ _id: req.params.id, organizationId: org(req) }).lean();
  if (!existing) return fail(res, 404, "Restoration outcome review not found");
  if (existing.status !== "returned_for_correction" || existing.version !== parsed.data.expectedVersion) return fail(res, 409, "Only the current returned review can be resubmitted");
  if (String(existing.proposerId) !== String(req.auth!.sub) && !managers.includes(req.auth!.role)) return fail(res, 403, "Only the proposer or a conservation manager can resubmit");
  const session = await mongoose.startSession();
  try {
    let updated: any;
    await session.withTransaction(async () => {
      const source: any = await Restoration.findOne({ _id: existing.restorationId, organizationId: org(req) }).session(session).lean();
      if (!source) throw Object.assign(new Error("Restoration work not found"), { status: 404 });
      const eligibility = evaluateRestorationOutcome(source);
      if (!eligibility.eligible) throw Object.assign(new Error(eligibility.reason), { status: 409 });
      const snapshot = sourceSnapshot(source), nextVersion = existing.version + 1, now = new Date();
      updated = await RestorationOutcomeReview.findOneAndUpdate(
        { _id: existing._id, organizationId: org(req), status: "returned_for_correction", version: parsed.data.expectedVersion },
        { $set: { summary: parsed.data.summary, evidenceReferences: parsed.data.evidenceReferences, sourceSnapshot: snapshot, sourceAssigneeId: source.assignedToUserId ?? null, metrics: eligibility.metrics, status: "proposed", reviewerId: null, reviewedAt: null, decisionRationale: "", updatedAt: now }, $push: { snapshotHistory: { version: nextVersion, snapshot, createdAt: now } }, $inc: { version: 1 } },
        { new: true, runValidators: true, session }
      );
      if (!updated) throw Object.assign(new Error("Review changed; refresh and retry"), { status: 409 });
      await RestorationOutcomeReviewEvent.create([{ organizationId: org(req), reviewId: existing._id, sequence: updated.version, action: "resubmitted", actorId: actor(req), rationale: parsed.data.summary, occurredAt: now }], { session });
      await writeAudit(req, "restoration_outcome_review.resubmitted", String(existing._id), session, { restorationId: String(existing.restorationId), version: updated.version });
    });
    res.json({ data: updated });
  } catch (error: any) { if (error.status) return fail(res, error.status, error.message); throw error; }
  finally { await session.endSession(); }
}));
