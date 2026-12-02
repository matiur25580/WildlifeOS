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
