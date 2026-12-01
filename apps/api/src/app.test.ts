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

  it("returns a consistent JSON 404 for unknown routes", async () => {
    const response = await fetch(`${baseUrl}/api/v1/unknown`);
    const body = await response.json() as { error: { status: number } };
    assert.equal(response.status, 404);
    assert.equal(body.error.status, 404);
  });
});
