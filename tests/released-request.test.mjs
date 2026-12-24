import test from "node:test";
import assert from "node:assert/strict";
import { reloadReleasedRequest } from "../lib/released-request.ts";

const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { response: { status } });

test("a request with other sub-requests of the executor stays open with fresh data", async () => {
  const group = { id: 7, requests: [{ id: 2 }] };
  assert.equal(await reloadReleasedRequest(async () => ({ data: group })), group);
});

test("a request the executor no longer sees closes the card silently: the action itself succeeded", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  for (const status of [403, 404]) {
    assert.equal(await reloadReleasedRequest(async () => { throw httpError(status); }), null, String(status));
  }
  assert.equal(log.mock.callCount(), 0);
});

test("any other failure never rejects either: the stale card is closed and the reason is logged", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  for (const failure of [httpError(500), new Error("Network Error"), null]) {
    assert.equal(await reloadReleasedRequest(async () => { throw failure; }), null);
  }
  assert.equal(log.mock.callCount(), 3);
});
