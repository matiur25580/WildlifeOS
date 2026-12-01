import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canTransitionIncident, compareObservationWindows } from "./conservation-intelligence.js";

describe("observation monitoring comparisons", () => {
  it("compares recorded observation counts without implying population estimates", () => {
    assert.deepEqual(compareObservationWindows(15, 10), {
      current: 15, previous: 10, deltaPercent: 50, trend: "rising"
    });
    assert.deepEqual(compareObservationWindows(8, 10), {
      current: 8, previous: 10, deltaPercent: -20, trend: "falling"
    });
    assert.equal(compareObservationWindows(10, 10).trend, "stable");
  });

  it("does not calculate a percentage without a baseline", () => {
    assert.deepEqual(compareObservationWindows(3, 0), {
      current: 3, previous: 0, deltaPercent: null, trend: "no_baseline"
    });
    assert.equal(compareObservationWindows(0, 0).trend, "no_activity");
  });
});

describe("incident response lifecycle", () => {
  it("requires ordered review and action before closure", () => {
    assert.equal(canTransitionIncident("reported", "under_review"), true);
    assert.equal(canTransitionIncident("under_review", "actioned"), true);
    assert.equal(canTransitionIncident("actioned", "resolved"), true);
    assert.equal(canTransitionIncident("reported", "closed"), false);
    assert.equal(canTransitionIncident("closed", "resolved"), false);
  });
});
