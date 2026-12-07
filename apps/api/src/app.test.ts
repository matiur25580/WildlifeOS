import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { AddressInfo } from "node:net";
import { app } from "./app.js";

describe("WildlifeOS API foundation", () => {
  let server: ReturnType<typeof app.listen>;
  let baseUrl: string;

  before(async () => {
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });

  it("exposes a versioned health endpoint", async () => {
    const response = await fetch(`${baseUrl}/api/v1/health`);
    const body = await response.json() as { status: string; service: string; version: string };
    assert.equal(response.status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.service, "wildlifeos-api");
    assert.equal(body.version, "v1");
  });

  it("rejects unauthenticated requests across every protected domain router", async () => {
    const paths = [
      "/api/v1/protected-areas",
      "/api/v1/conservation/species",
      "/api/v1/conservation/habitats",
      "/api/v1/conservation/observations",
      "/api/v1/conservation/patrols",
      "/api/v1/conservation/incidents",
      "/api/v1/conservation/projects",
      "/api/v1/conservation/rescue-cases",
      "/api/v1/conservation/rescue-closeouts",
      "/api/v1/conservation/restoration-reviews"
    ];
    for (const path of paths) {
      const response = await fetch(`${baseUrl}${path}`);
      assert.equal(response.status, 401, `expected ${path} to require authentication`);
    }
  });

  it("returns a consistent JSON 404 for unknown routes", async () => {
    const response = await fetch(`${baseUrl}/api/v1/unknown`);
    const body = await response.json() as { error: { status: number } };
    assert.equal(response.status, 404);
    assert.equal(body.error.status, 404);
  });
});
