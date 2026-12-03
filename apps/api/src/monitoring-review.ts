export type MonitoringReviewDecision = "verified" | "follow_up_required";

export function canReviewMonitoringEntry(input: {
  recordedBy: string;
  reviewerId: string;
  existingDecision?: MonitoringReviewDecision | null;
}): boolean {
  return input.recordedBy !== input.reviewerId && !input.existingDecision;
}

export function isMonitoringReviewDecision(value: string): value is MonitoringReviewDecision {
  return value === "verified" || value === "follow_up_required";
}
