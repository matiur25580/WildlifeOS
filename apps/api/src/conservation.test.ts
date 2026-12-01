import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hasPermission } from "./security/permissions.js";

describe("WildlifeOS conservation authorization", () => {
  it("allows field teams to submit observations and create patrols", () => {
    assert.equal(hasPermission("field_officer", "observations:create"), true);
    assert.equal(hasPermission("field_officer", "patrols:create"), true);
    assert.equal(hasPermission("field_officer", "incidents:create"), true);
  });
  it("keeps taxonomy administration and analytics scoped by role", () => {
    assert.equal(hasPermission("researcher", "species:create"), true);
    assert.equal(hasPermission("viewer", "species:create"), false);
    assert.equal(hasPermission("viewer", "conservation:analytics"), true);
    assert.equal(hasPermission("field_officer", "conservation:analytics"), false);
  });
  it("does not grant write permissions to viewers", () => {
    for (const permission of ["species:create","habitats:create","observations:create","patrols:create","incidents:create"] as const) {
      assert.equal(hasPermission("viewer", permission), false);
    }
  });
});
