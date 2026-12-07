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

  it("rejects unauthenticated requests across every protected domain router", async () => {\n    const paths = [\n      "/api/v1/protected-areas",\n      "/api/v1/conservation/species",\n      "/api/v1/conservation/habitats",\n      "/api/v1/conservation/observations",\n      "/api/v1/conservation/patrols",\n      "/api/v1/conservation/incidents",\n      "/api/v1/conservation/projects",\n      "/api/v1/conservation/rescue-cases",\n      "/api/v1/conservation/rescue-closeouts",\n      "/api/v1/conservation/restoration-reviews"\n    ];\n    for (const path of paths) {\n      const response = await fetch(`${baseUrl}${path}`);\n      assert.equal(response.status, 401, `expected ${path} to require authentication`);\n    }\n  });\n\n  it("returns a consistent JSON 404 for unknown routes", async () => {
    const response = await fetch(`${baseUrl}/api/v1/unknown`);
    const body = await response.json() as { error: { status: number } };
    assert.equal(response.status, 404);
    assert.equal(body.error.status, 404);
  });
});
