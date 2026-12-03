import mongoose, { Schema } from "mongoose";
import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { AuditEvent } from "../models/audit-event.js";
import { RescueCase } from "./rescue.js";
import { canReviewRescueCloseout, evaluateRescueCloseoutEligibility, isSafeRescueEvidenceReference } from "../rescue-closeout.js";

const closeoutSchema = new Schema({
 organizationId: { type: Schema.Types.ObjectId, required: true, immutable: true },
 caseId: { type: Schema.Types.ObjectId, required: true, immutable: true },
 caseReference: { type: String, required: true, immutable: true },
 proposerId: { type: Schema.Types.ObjectId, required: true, immutable: true },
 caseCreatorId: { type: Schema.Types.ObjectId, required: true, immutable: true },
 caseOwnerId: { type: Schema.Types.ObjectId, default: null, immutable: true },
 outcome: { type: String, enum: ["released", "not_releasable"], required: true, immutable: true },
 closedAt: { type: Date, required: true },
 careSummary: { type: String, required: true, maxlength: 3000 },
 followUpCompletionState: { type: String, enum: ["complete", "manager_exception", "not_applicable"], required: true },
 unresolvedConcerns: { type: String, default: "", maxlength: 3000 },
 evidenceReferences: { type: [String], default: [] },
 snapshot: { type: Schema.Types.Mixed, required: true },
 snapshotHistory: [{ version: { type: Number, required: true }, snapshot: { type: Schema.Types.Mixed, required: true }, createdAt: { type: Date, required: true } }],
 status: { type: String, enum: ["proposed", "returned_for_follow_up", "approved"], default: "proposed", index: true },
 version: { type: Number, required: true, default: 1 },
 reviewerId: { type: Schema.Types.ObjectId, default: null },
 reviewedAt: { type: Date, default: null },
 decisionNote: { type: String, default: "", maxlength: 2000 },
 createdAt: { type: Date, default: Date.now, immutable: true },
 updatedAt: { type: Date, default: Date.now }
}, { versionKey: false });
closeoutSchema.index({ organizationId: 1, caseId: 1 }, { unique: true });
closeoutSchema.index({ organizationId: 1, status: 1, updatedAt: -1 });
const RescueCaseCloseout = mongoose.models.WildlifeRescueCaseCloseout ?? mongoose.model("WildlifeRescueCaseCloseout", closeoutSchema);
const closeoutEventSchema = new Schema({
 organizationId: { type: Schema.Types.ObjectId, required: true, immutable: true },
 closeoutId: { type: Schema.Types.ObjectId, required: true, immutable: true },
 sequence: { type: Number, required: true, immutable: true },
 action: { type: String, enum: ["proposed", "resubmitted", "approved", "returned_for_follow_up"], required: true, immutable: true },
 actorId: { type: Schema.Types.ObjectId, required: true, immutable: true },
 rationale: { type: String, required: true, maxlength: 2000, immutable: true },
 occurredAt: { type: Date, required: true, immutable: true }
}, { versionKey: false, timestamps: false });
closeoutEventSchema.index({ organizationId: 1, closeoutId: 1, sequence: 1 }, { unique: true });
const CloseoutEvent = mongoose.models.WildlifeRescueCaseCloseoutEvent ?? mongoose.model("WildlifeRescueCaseCloseoutEvent", closeoutEventSchema);

export const rescueCloseoutsRouter = Router();
rescueCloseoutsRouter.use(authenticate);
const managers = ["owner", "admin", "conservation_manager"];
const proposalRoles = [...managers, "field_officer", "researcher"];
const oid = (value: string) => mongoose.isValidObjectId(value);
const orgId = (req: any) => new mongoose.Types.ObjectId(req.auth!.org);
const userId = (req: any) => new mongoose.Types.ObjectId(req.auth!.sub);
function fail(res: any, status: number, message: string) { return res.status(status).json({ error: { message, status } }); }
function snapshotCase(item: any) {
 return {
  caseId: String(item._id), reference: item.reference, status: item.status, reportedAt: item.reportedAt,
  speciesId: String(item.speciesId), protectedAreaId: String(item.protectedAreaId), habitatId: item.habitatId ? String(item.habitatId) : null,
  assessment: item.assessment ?? null, careEntries: (item.careEntries ?? []).map((x: any) => ({ careType: x.careType, notes: x.notes, recordedBy: String(x.recordedBy), recordedAt: x.recordedAt })),
  releaseReview: item.releaseReview ?? null,
  monitoringEntries: (item.monitoringEntries ?? []).map((x: any) => ({ observationId: String(x._id), observedAt: x.observedAt, outcome: x.outcome, notes: x.notes, review: x.review ?? null })),
  followUpResolutions: (item.followUpResolutions ?? []).map((x: any) => ({ observationId: String(x.observationId), disposition: x.disposition, rationale: x.rationale, reviewerId: String(x.reviewerId), reviewedAt: x.reviewedAt })),
  caseVersion: item.__v ?? 0
 };
}
async function audit(req: any, action: string, resourceId: string, metadata: Record<string, unknown>, session: mongoose.ClientSession) {
 await AuditEvent.create([{ organizationId: orgId(req), actorUserId: userId(req), action, resourceType: "wildlife_rescue_closeout", resourceId, metadata }], { session });
}
function eligibility(item: any) {
 return evaluateRescueCloseoutEligibility({
  status: item.status, createdBy: String(item.createdBy), assignedToUserId: item.assignedToUserId ? String(item.assignedToUserId) : null,
  assessment: item.assessment, careEntries: item.careEntries ?? [], releaseReview: item.releaseReview,
  monitoringEntries: item.monitoringEntries ?? [], followUpResolutions: item.followUpResolutions ?? []
 });
}
const proposalInput = z.object({
 closedAt: z.string().datetime(), careSummary: z.string().trim().min(20).max(3000),
 unresolvedConcerns: z.string().trim().max(3000).default(""),
 evidenceReferences: z.array(z.string().trim().max(520)).max(20).default([])
}).strict().superRefine((value, ctx) => {
 value.evidenceReferences.forEach((ref, index) => { if (!isSafeRescueEvidenceReference(ref)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["evidenceReferences", index], message: "Evidence references must use vault://, s3:// or gs:// opaque pointers without traversal" }); });
});
rescueCloseoutsRouter.get("/", asyncHandler(async (req, res) => {
 if (!["owner", "admin", "conservation_manager", "field_officer", "researcher", "viewer"].includes(req.auth!.role)) return fail(res, 403, "Insufficient permission");
 const query = z.object({ status: z.enum(["proposed", "returned_for_follow_up", "approved"]).optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20) }).parse(req.query);
 const filter: any = { organizationId: orgId(req) }; if (query.status) filter.status = query.status;
 const [items, total] = await Promise.all([RescueCaseCloseout.find(filter).sort({ updatedAt: -1, _id: -1 }).skip((query.page - 1) * query.limit).limit(query.limit).lean(), RescueCaseCloseout.countDocuments(filter)]);
 res.json({ data: items, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } });
}));
rescueCloseoutsRouter.get("/:id", asyncHandler(async (req, res) => {
 if (!oid(String(req.params.id))) return fail(res, 400, "Invalid closeout id");
 const [item, events] = await Promise.all([
  RescueCaseCloseout.findOne({ _id: String(req.params.id), organizationId: orgId(req) }).lean(),
  CloseoutEvent.find({ closeoutId: String(req.params.id), organizationId: orgId(req) }).sort({ sequence: 1 }).limit(100).lean()
 ]);
 if (!item) return fail(res, 404, "Rescue closeout not found");
 res.json({ data: item, events });
}));
rescueCloseoutsRouter.post("/cases/:caseId/follow-up-resolutions", asyncHandler(async (req, res) => {
 if (!managers.includes(req.auth!.role)) return fail(res, 403, "Only conservation managers can resolve or accept follow-up exceptions");
 if (!oid(String(req.params.caseId))) return fail(res, 400, "Invalid rescue case id");
 const p = z.object({ observationId: z.string().refine(oid), disposition: z.enum(["resolved", "accepted_exception"]), rationale: z.string().trim().min(20).max(2000) }).strict().safeParse(req.body);
 if (!p.success) return res.status(400).json({ error: { message: "A valid observation, disposition and reasoned note are required", issues: p.error.flatten(), status: 400 } });
 const session = await mongoose.startSession();
 try {
  let updated: any;
  await session.withTransaction(async () => {
   updated = await RescueCase.findOneAndUpdate({
    _id: String(req.params.caseId), organizationId: orgId(req), status: "released",
    monitoringEntries: { $elemMatch: { _id: p.data.observationId, "review.status": "follow_up_required" } },
    "followUpResolutions.observationId": { $ne: p.data.observationId }
   }, { $push: { followUpResolutions: { observationId: p.data.observationId, disposition: p.data.disposition, rationale: p.data.rationale, reviewerId: userId(req), reviewedAt: new Date() } }, $inc: { __v: 1 } }, { new: true, runValidators: true, session });
   if (!updated) throw Object.assign(new Error("Follow-up was not found, is not manager-confirmed, or already has a resolution"), { status: 409 });
   await audit(req, "wildlife_rescue_case.follow_up_resolved", String(updated._id), { observationId: p.data.observationId, disposition: p.data.disposition }, session);
  });
  res.status(201).json({ data: updated });
 } catch (error: any) { if (error.status) return fail(res, error.status, error.message); throw error; }
 finally { await session.endSession(); }
}));
rescueCloseoutsRouter.post("/cases/:caseId/proposals", asyncHandler(async (req, res) => {
 if (!proposalRoles.includes(req.auth!.role)) return fail(res, 403, "Insufficient permission to propose rescue closeout");
 if (!oid(String(req.params.caseId))) return fail(res, 400, "Invalid rescue case id");
 const parsed = proposalInput.safeParse(req.body);
 if (!parsed.success) return res.status(400).json({ error: { message: "Invalid closeout proposal", issues: parsed.error.flatten(), status: 400 } });
 const item: any = await RescueCase.findOne({ _id: String(req.params.caseId), organizationId: orgId(req) }).lean();
 if (!item) return fail(res, 404, "Rescue case not found");
 if (!managers.includes(req.auth!.role) && String(item.assignedToUserId ?? item.createdBy) !== String(req.auth!.sub)) return fail(res, 403, "Only the assigned case owner or a conservation manager can propose closeout");
 const check = eligibility(item); if (!check.eligible) return fail(res, 409, check.reason ?? "Case is not eligible for closeout");
 const session = await mongoose.startSession();
 try {
  let closeout: any;
  await session.withTransaction(async () => {
   [closeout] = await RescueCaseCloseout.create([{
    organizationId: orgId(req), caseId: item._id, caseReference: item.reference, proposerId: userId(req),
    caseCreatorId: item.createdBy, caseOwnerId: item.assignedToUserId ?? null, outcome: item.status,
    closedAt: new Date(parsed.data.closedAt), careSummary: parsed.data.careSummary, followUpCompletionState: check.followUpCompletionState,
    unresolvedConcerns: parsed.data.unresolvedConcerns, evidenceReferences: parsed.data.evidenceReferences,
    snapshot: snapshotCase(item), snapshotHistory: [{ version: 1, snapshot: snapshotCase(item), createdAt: new Date() }], status: "proposed", version: 1, updatedAt: new Date()
   }], { session });
   await CloseoutEvent.create([{ organizationId: orgId(req), closeoutId: closeout._id, sequence: 1, action: "proposed", actorId: userId(req), rationale: parsed.data.careSummary, occurredAt: new Date() }], { session });
   await audit(req, "wildlife_rescue_closeout.proposed", String(closeout._id), { caseId: String(item._id), caseReference: item.reference, followUpCompletionState: check.followUpCompletionState }, session);
  });
  res.status(201).json({ data: closeout });
 } catch (error: any) {
  if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) return fail(res, 409, "A closeout proposal already exists for this rescue case");
  throw error;
 } finally { await session.endSession(); }
}));
rescueCloseoutsRouter.patch("/:id/resubmit", asyncHandler(async (req, res) => {
 if (!oid(String(req.params.id))) return fail(res, 400, "Invalid closeout id");
 const parsed = z.object({ closedAt: z.string().datetime(), careSummary: z.string().trim().min(20).max(3000), unresolvedConcerns: z.string().trim().max(3000).default(""), evidenceReferences: z.array(z.string().trim().max(520)).max(20).default([]), expectedVersion: z.number().int().min(1) }).strict().superRefine((value, ctx) => { value.evidenceReferences.forEach((ref, index) => { if (!isSafeRescueEvidenceReference(ref)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["evidenceReferences", index], message: "Evidence references must use safe vault://, s3:// or gs:// pointers" }); }); }).safeParse(req.body);
 if (!parsed.success) return res.status(400).json({ error: { message: "Invalid closeout resubmission", issues: parsed.error.flatten(), status: 400 } });
 const existing: any = await RescueCaseCloseout.findOne({ _id: String(req.params.id), organizationId: orgId(req) }).lean();
 if (!existing) return fail(res, 404, "Rescue closeout not found");
 if (existing.status !== "returned_for_follow_up" || existing.version !== parsed.data.expectedVersion) return fail(res, 409, "Closeout is not awaiting resubmission or has changed");
 if (String(existing.proposerId) !== String(req.auth!.sub) && !managers.includes(req.auth!.role)) return fail(res, 403, "Only the original proposer or a conservation manager can resubmit");
 const item: any = await RescueCase.findOne({ _id: existing.caseId, organizationId: orgId(req) }).lean();
 if (!item) return fail(res, 404, "Rescue case not found");
 const check = eligibility(item); if (!check.eligible) return fail(res, 409, check.reason ?? "Case is not eligible for closeout");
 const session = await mongoose.startSession();
 try {
  let updated: any;
  await session.withTransaction(async () => {
   updated = await RescueCaseCloseout.findOneAndUpdate({ _id: existing._id, organizationId: orgId(req), status: "returned_for_follow_up", version: parsed.data.expectedVersion }, {
    $set: { closedAt: new Date(parsed.data.closedAt), careSummary: parsed.data.careSummary, followUpCompletionState: check.followUpCompletionState, unresolvedConcerns: parsed.data.unresolvedConcerns, evidenceReferences: parsed.data.evidenceReferences, snapshot: snapshotCase(item), status: "proposed", reviewerId: null, reviewedAt: null, decisionNote: "", updatedAt: new Date() },
    $push: { snapshotHistory: { version: parsed.data.expectedVersion + 1, snapshot: snapshotCase(item), createdAt: new Date() } }, $inc: { version: 1 }
   }, { new: true, runValidators: true, session });
   if (!updated) throw Object.assign(new Error("Closeout changed; refresh and retry"), { status: 409 });
   await CloseoutEvent.create([{ organizationId: orgId(req), closeoutId: existing._id, sequence: updated.version, action: "resubmitted", actorId: userId(req), rationale: parsed.data.careSummary, occurredAt: new Date() }], { session });
   await audit(req, "wildlife_rescue_closeout.resubmitted", String(existing._id), { caseId: String(existing.caseId), version: updated.version }, session);
  });
  res.json({ data: updated });
 } catch (error: any) { if (error.status) return fail(res, error.status, error.message); throw error; }
 finally { await session.endSession(); }
}));
rescueCloseoutsRouter.patch("/:id/decision", asyncHandler(async (req, res) => {
 if (!managers.includes(req.auth!.role)) return fail(res, 403, "Only conservation managers can decide rescue closeout");
 if (!oid(String(req.params.id))) return fail(res, 400, "Invalid closeout id");
 const p = z.object({ decision: z.enum(["approved", "returned_for_follow_up"]), rationale: z.string().trim().min(20).max(2000), expectedVersion: z.number().int().min(1) }).strict().safeParse(req.body);
 if (!p.success) return res.status(400).json({ error: { message: "Decision, rationale and expected version are required", issues: p.error.flatten(), status: 400 } });
 const existing: any = await RescueCaseCloseout.findOne({ _id: String(req.params.id), organizationId: orgId(req) }).lean();
 if (!existing) return fail(res, 404, "Rescue closeout not found");
 if (existing.status !== "proposed" || existing.version !== p.data.expectedVersion) return fail(res, 409, "Closeout state changed; refresh before deciding");
 if (!canReviewRescueCloseout({ proposerId: String(existing.proposerId), caseCreatorId: String(existing.caseCreatorId), caseOwnerId: existing.caseOwnerId ? String(existing.caseOwnerId) : null, reviewerId: String(req.auth!.sub) })) return fail(res, 403, "Closeout reviewer must be independent of proposer, case creator and assigned owner");
 const session = await mongoose.startSession();
 try {
  let updated: any;
  await session.withTransaction(async () => {
   const nextStatus = p.data.decision === "approved" ? "approved" : "returned_for_follow_up";
   if (p.data.decision === "approved") {
    const item: any = await RescueCase.findOne({ _id: existing.caseId, organizationId: orgId(req) }).lean();
    if (!item) throw Object.assign(new Error("Rescue case not found"), { status: 404 });
    const check = eligibility(item); if (!check.eligible) throw Object.assign(new Error(check.reason ?? "Rescue case is no longer eligible for closeout"), { status: 409 });
    if ((item.__v ?? 0) !== (existing.snapshot as any).caseVersion || JSON.stringify(snapshotCase(item)) !== JSON.stringify(existing.snapshot)) throw Object.assign(new Error("Rescue case changed after proposal; refresh and resubmit"), { status: 409 });
    const changed = await RescueCase.findOneAndUpdate({ _id: existing.caseId, organizationId: orgId(req), status: item.status, __v: item.__v ?? 0 }, {
     $set: { status: "closed" }, $push: { history: { fromStatus: item.status, toStatus: "closed", actorId: userId(req), notes: p.data.rationale, at: new Date() } }, $inc: { __v: 1 }
    }, { new: true, runValidators: true, session });
    if (!changed) throw Object.assign(new Error("Rescue case changed; refresh and retry"), { status: 409 });
   }
   updated = await RescueCaseCloseout.findOneAndUpdate({ _id: existing._id, organizationId: orgId(req), status: "proposed", version: p.data.expectedVersion }, {
    $set: { status: nextStatus, reviewerId: userId(req), reviewedAt: new Date(), decisionNote: p.data.rationale, updatedAt: new Date() }, $inc: { version: 1 }
   }, { new: true, runValidators: true, session });
   if (!updated) throw Object.assign(new Error("Closeout changed; refresh and retry"), { status: 409 });
   await CloseoutEvent.create([{ organizationId: orgId(req), closeoutId: existing._id, sequence: updated.version, action: nextStatus === "approved" ? "approved" : "returned_for_follow_up", actorId: userId(req), rationale: p.data.rationale, occurredAt: new Date() }], { session });
   await audit(req, "wildlife_rescue_closeout." + nextStatus, String(existing._id), { caseId: String(existing.caseId), caseReference: existing.caseReference }, session);
  });
  res.json({ data: updated });
 } catch (error: any) { if (error.status) return fail(res, error.status, error.message); throw error; }
 finally { await session.endSession(); }
}));
