import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canReviewRescueCloseout, evaluateRescueCloseoutEligibility, isSafeRescueEvidenceReference } from "./rescue-closeout.js";
const base = { status: "released", createdBy: "creator", assignedToUserId: "owner", careEntries: [{}], releaseReview: { decision: "approved" }, monitoringEntries: [{ _id: "obs-1", outcome: "healthy", review: { status: "verified" } }], followUpResolutions: [] };
describe("rescue closeout eligibility", () => {
 it("requires released or not-releasable terminal source records", () => {
  assert.equal(evaluateRescueCloseoutEligibility({ ...base, status: "in_care" }).eligible, false);
  assert.equal(evaluateRescueCloseoutEligibility({ ...base, status: "not_releasable", releaseReview: { decision: "rejected" }, monitoringEntries: [] }).eligible, true);
 });
 it("requires care, release approval and independently reviewed monitoring", () => {
  assert.equal(evaluateRescueCloseoutEligibility({ ...base, careEntries: [] }).eligible, false);
  assert.equal(evaluateRescueCloseoutEligibility({ ...base, releaseReview: { decision: "rejected" } }).eligible, false);
  assert.equal(evaluateRescueCloseoutEligibility({ ...base, monitoringEntries: [{ _id: "obs-2", outcome: "healthy" }] }).eligible, false);
 });
 it("blocks unresolved manager-confirmed follow-up and permits documented resolution", () => {
  const followup = { ...base, monitoringEntries: [{ _id: "obs-3", outcome: "needs_follow_up", review: { status: "follow_up_required" } }] };
  assert.equal(evaluateRescueCloseoutEligibility(followup).eligible, false);
  assert.equal(evaluateRescueCloseoutEligibility({ ...followup, followUpResolutions: [{ observationId: "obs-3", disposition: "resolved", rationale: "Additional observation completed and reviewed", reviewerId: "manager" }] }).followUpCompletionState, "complete");
  assert.equal(evaluateRescueCloseoutEligibility({ ...followup, followUpResolutions: [{ observationId: "obs-3", disposition: "accepted_exception", rationale: "Documented risk accepted by conservation leadership", reviewerId: "manager" }] }).followUpCompletionState, "manager_exception");
 });
 it("enforces independent reviewers and safe evidence pointers", () => {
  assert.equal(canReviewRescueCloseout({ proposerId: "p", caseCreatorId: "c", caseOwnerId: "o", reviewerId: "r" }), true);
  assert.equal(canReviewRescueCloseout({ proposerId: "p", caseCreatorId: "c", caseOwnerId: "o", reviewerId: "o" }), false);
  assert.equal(isSafeRescueEvidenceReference("vault://case/evidence-1"), true);
  assert.equal(isSafeRescueEvidenceReference("https://example.com/file"), false);
  assert.equal(isSafeRescueEvidenceReference("s3://bucket/../secret"), false);
 });
});
