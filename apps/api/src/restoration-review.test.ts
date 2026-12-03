import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canReviewRestorationOutcome, evaluateRestorationOutcome, isSafeRestorationEvidenceReference } from "./restoration-review.js";

describe("restoration outcome eligibility", () => {
  it("requires completed work and at least one actual measurement", () => {
    assert.equal(evaluateRestorationOutcome({ status: "in_progress", actualPlants: 10 }).eligible, false);
    assert.equal(evaluateRestorationOutcome({ status: "completed" }).eligible, false);
    assert.equal(evaluateRestorationOutcome({ status: "completed", actualPlants: 10 }).eligible, true);
  });
  it("compares target and actual metrics independently without inventing missing values", () => {
    const result = evaluateRestorationOutcome({ status: "completed", targetAreaHectares: 5, actualAreaHectares: 4, targetPlants: 0 });
    assert.equal(result.eligible, true);
    if (!result.eligible) return;
    assert.equal(result.metrics.area.attainmentPercent, 80);
    assert.equal(result.metrics.plants.state, "not_supplied");
    assert.equal(result.metrics.plants.attainmentPercent, null);
  });
  it("handles zero targets without dividing by zero", () => {
    const result = evaluateRestorationOutcome({ status: "completed", targetPlants: 0, actualPlants: 5 });
    assert.equal(result.eligible, true);
    if (result.eligible) { assert.equal(result.metrics.plants.attainmentPercent, null); assert.equal(result.metrics.plants.aboveTarget, true); }
  });
  it("flags above-target measurements without treating them as ecological success", () => {
    const result = evaluateRestorationOutcome({ status: "completed", targetPlants: 10, actualPlants: 12 });
    assert.equal(result.eligible, true);
    if (result.eligible) assert.equal(result.metrics.plants.aboveTarget, true);
  });
  it("rejects invalid measurements", () => {
    assert.equal(evaluateRestorationOutcome({ status: "completed", actualAreaHectares: -1 }).eligible, false);
    assert.equal(evaluateRestorationOutcome({ status: "completed", actualPlants: 1.5 }).eligible, false);
  });
});
describe("independent review and evidence references", () => {
  it("prevents proposer, creator or assignee from reviewing", () => {
    assert.equal(canReviewRestorationOutcome({ proposerId: "a", creatorId: "b", assigneeId: "c", reviewerId: "d" }), true);
    assert.equal(canReviewRestorationOutcome({ proposerId: "a", creatorId: "b", reviewerId: "a" }), false);
    assert.equal(canReviewRestorationOutcome({ proposerId: "a", creatorId: "b", assigneeId: "c", reviewerId: "c" }), false);
  });
  it("accepts opaque vault references and rejects public URLs and traversal", () => {
    assert.equal(isSafeRestorationEvidenceReference("vault://restoration/evidence-01"), true);
    assert.equal(isSafeRestorationEvidenceReference("https://example.com/evidence"), false);
    assert.equal(isSafeRestorationEvidenceReference("s3://bucket/../secret"), false);
  });
});
