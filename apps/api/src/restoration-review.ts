export type RestorationOutcomeSource = {
  status: string;
  targetAreaHectares?: number | null;
  actualAreaHectares?: number | null;
  targetPlants?: number | null;
  actualPlants?: number | null;
};
export type MetricReview = {
  state: "not_configured" | "not_supplied" | "measured";
  target: number | null;
  actual: number | null;
  attainmentPercent: number | null;
  aboveTarget: boolean;
};
function metric(target?: number | null, actual?: number | null): MetricReview {
  if (target === undefined || target === null) return { state: "not_configured", target: null, actual: actual ?? null, attainmentPercent: null, aboveTarget: false };
  if (actual === undefined || actual === null) return { state: "not_supplied", target, actual: null, attainmentPercent: null, aboveTarget: false };
  return { state: "measured", target, actual, attainmentPercent: target > 0 ? Math.round((actual / target) * 10000) / 100 : null, aboveTarget: actual > target };
}
export function evaluateRestorationOutcome(source: RestorationOutcomeSource): { eligible: false; reason: string } | { eligible: true; metrics: { area: MetricReview; plants: MetricReview } } {
  if (source.status !== "completed") return { eligible: false, reason: "Only completed restoration work can be reviewed" };
  const hasArea = source.actualAreaHectares !== undefined && source.actualAreaHectares !== null;
  const hasPlants = source.actualPlants !== undefined && source.actualPlants !== null;
  if (!hasArea && !hasPlants) return { eligible: false, reason: "At least one measured outcome is required" };
  if ((hasArea && (!Number.isFinite(Number(source.actualAreaHectares)) || Number(source.actualAreaHectares) < 0)) || (hasPlants && (!Number.isInteger(Number(source.actualPlants)) || Number(source.actualPlants) < 0))) {
    return { eligible: false, reason: "Recorded outcome measurements are invalid" };
  }
  return { eligible: true, metrics: { area: metric(source.targetAreaHectares, source.actualAreaHectares), plants: metric(source.targetPlants, source.actualPlants) } };
}
export function canReviewRestorationOutcome(input: { proposerId: string; creatorId: string; assigneeId?: string | null; reviewerId: string }) {
  return input.proposerId !== input.reviewerId && input.creatorId !== input.reviewerId && (!input.assigneeId || input.assigneeId !== input.reviewerId);
}
export function isSafeRestorationEvidenceReference(value: string) {
  return /^(vault|s3|gs):\/\/[A-Za-z0-9._/-]{1,500}$/.test(value) && !value.includes("..") && !value.includes("\\");
}
