import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hashPassword, verifyPassword } from "./password.js";
import { hasPermission } from "./permissions.js";
import { createAccessToken, verifyAccessToken } from "./tokens.js";

describe("identity security primitives", () => {
  it("verifies a password hash without storing the original password", async () => {
    const encoded = await hashPassword("conservation-passphrase");
    assert.notEqual(encoded, "conservation-passphrase");
    assert.equal(await verifyPassword("conservation-passphrase", encoded), true);
    assert.equal(await verifyPassword("wrong-passphrase", encoded), false);
  });

  it("signs short-lived access claims and rejects tampering", () => {
    const token = createAccessToken({ sub: "user-1", org: "org-1", membership: "membership-1", role: "owner" });
    assert.equal(verifyAccessToken(token)?.role, "owner");
    const signatureStart = token.lastIndexOf(".") + 1;
    const signature = token.slice(signatureStart);
    const tampered = token.slice(0, signatureStart) + (signature.startsWith("a") ? "b" : "a") + signature.slice(1);
    assert.equal(verifyAccessToken(tampered), null);
  });

  it("enforces role-specific protected-area permissions", () => {
    assert.equal(hasPermission("owner", "protectedAreas:create"), true);
    assert.equal(hasPermission("researcher", "protectedAreas:read"), true);
    assert.equal(hasPermission("researcher", "protectedAreas:create"), false);
    assert.equal(hasPermission("viewer", "protectedAreas:archive"), false);
  });
});
