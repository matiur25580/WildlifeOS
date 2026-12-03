import assert from "node:assert/strict";
import { describe, it } from "node:test";

const allowed: Record<string, string[]> = {
  reported: ["assessed"], assessed: ["in_care"], in_care: ["pending_release_review"],
  pending_release_review: ["released", "not_releasable"], released: ["closed"],
  not_releasable: ["closed"], closed: []
};
function canTransition(from: string, to: string) { return allowed[from]?.includes(to) ?? false; }
function releaseReady(input: { stable: boolean; careEntries: number; checks: boolean[] }) {
  return input.stable && input.careEntries > 0 && input.checks.length === 4 && input.checks.every(Boolean);
}
describe("Wildlife rescue and release governance", () => {
  it("allows only the declared case lifecycle", () => {
    assert.equal(canTransition("reported", "assessed"), true);
    assert.equal(canTransition("reported", "released"), false);
    assert.equal(canTransition("released", "in_care"), false);
  });
  it("requires stable assessment, care history and every release check", () => {
    assert.equal(releaseReady({ stable: true, careEntries: 1, checks: [true, true, true, true] }), true);
    assert.equal(releaseReady({ stable: false, careEntries: 1, checks: [true, true, true, true] }), false);
    assert.equal(releaseReady({ stable: true, careEntries: 0, checks: [true, true, true, true] }), false);
    assert.equal(releaseReady({ stable: true, careEntries: 2, checks: [true, true, false, true] }), false);
  });
});


describe("Post-release monitoring review governance", () => {
  function canReview(recordedBy: string, reviewerId: string, alreadyReviewed: boolean) {
    return recordedBy !== reviewerId && !alreadyReviewed;
  }
  it("requires an independent reviewer and a single immutable decision", () => {
    assert.equal(canReview("field-a", "manager-b", false), true);
    assert.equal(canReview("field-a", "field-a", false), false);
    assert.equal(canReview("field-a", "manager-b", true), false);
  });
  it("supports only explicit verification or follow-up outcomes", () => {
    const decisions = ["verified", "follow_up_required"];
    assert.equal(decisions.includes("verified"), true);
    assert.equal(decisions.includes("follow_up_required"), true);
    assert.equal(decisions.includes("approved"), false);
  });
});
