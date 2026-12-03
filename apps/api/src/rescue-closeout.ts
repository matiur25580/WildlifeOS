export type CloseoutMonitoring = { outcome: string; review?: { status?: string }; _id?: string };
export type FollowUpResolution = { observationId: string; disposition: "resolved" | "accepted_exception"; rationale: string; reviewerId: string };
export type RescueCloseoutCase = {
 status: string; createdBy: string; assignedToUserId?: string | null;
 assessment?: { condition?: string };
 careEntries: unknown[];
 releaseReview?: { decision?: string };
 monitoringEntries: CloseoutMonitoring[];
 followUpResolutions: FollowUpResolution[];
};
export type Eligibility = { eligible: boolean; reason?: string; followUpCompletionState?: "complete" | "manager_exception" | "not_applicable"; unresolvedConcerns: string[] };
export function evaluateRescueCloseoutEligibility(item: RescueCloseoutCase): Eligibility {
 if (!["released", "not_releasable"].includes(item.status)) return { eligible: false, reason: "Only released or not-releasable cases can be proposed for closeout", unresolvedConcerns: [] };
 if (!item.careEntries?.length) return { eligible: false, reason: "At least one recorded care entry is required", unresolvedConcerns: [] };
 if (item.status === "released" && item.releaseReview?.decision !== "approved") return { eligible: false, reason: "An approved release decision is required", unresolvedConcerns: [] };
 if (item.status === "not_releasable" && item.releaseReview?.decision !== "rejected") return { eligible: false, reason: "A recorded not-releasable decision is required", unresolvedConcerns: [] };
 if (item.status === "not_releasable") return { eligible: true, followUpCompletionState: "not_applicable", unresolvedConcerns: [] };
 if (!item.monitoringEntries?.length) return { eligible: false, reason: "At least one post-release monitoring observation is required", unresolvedConcerns: [] };
 const pending = item.monitoringEntries.filter(entry => !entry.review?.status);
 if (pending.length) return { eligible: false, reason: "Every post-release observation must have an independent review", unresolvedConcerns: pending.map(entry => `Monitoring observation ${entry._id ?? "unknown"} is awaiting review`) };
 const required = item.monitoringEntries.filter(entry => entry.review?.status === "follow_up_required");
 const resolutions = new Map((item.followUpResolutions ?? []).map(item => [item.observationId, item]));
 const unresolved = required.filter(entry => !resolutions.has(String(entry._id))).map(entry => `Monitoring observation ${entry._id ?? "unknown"} has manager-confirmed follow-up without a closeout resolution`);
 if (unresolved.length) return { eligible: false, reason: "Manager-confirmed follow-up must be resolved or have a documented manager-approved exception", unresolvedConcerns: unresolved };
 const exceptions = required.some(entry => resolutions.get(String(entry._id))?.disposition === "accepted_exception");
 return { eligible: true, followUpCompletionState: exceptions ? "manager_exception" : "complete", unresolvedConcerns: [] };
}
export function canReviewRescueCloseout(input: { proposerId: string; caseCreatorId: string; caseOwnerId?: string | null; reviewerId: string }): boolean {
 return input.proposerId !== input.reviewerId && input.caseCreatorId !== input.reviewerId && (!input.caseOwnerId || input.caseOwnerId !== input.reviewerId);
}
export function isSafeRescueEvidenceReference(value: string): boolean {
 return /^(vault|s3|gs):\/\/[A-Za-z0-9._/-]{1,500}$/.test(value) && !value.includes("..") && !value.includes("\\");
}
