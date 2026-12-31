import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const schema = JSON.parse(readFileSync(new URL("./platform-service-webhook-v1.schema.json", import.meta.url), "utf8"));
const types = new Set(schema.properties.type.enum);

test("Blogger and D1/VPS continuity lifecycle events are registered", () => {
  for (const type of [
    "blogger.blogs.reconcile.queued",
    "blogger.blogs.reconcile.applied",
    "blogger.blogs.reconcile.rejected",
    "continuity.d1.quota.observed",
    "continuity.vps.job.accepted",
    "continuity.vps.job.acknowledged",
    "continuity.vps.job.expired",
    "continuity.replay.completed",
    "continuity.failback.verified"
  ]) assert.ok(types.has(type), "missing event type: " + type);
});

test("event envelope remains strict and metadata-only", () => {
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.data.additionalProperties, false);
  assert.ok(schema.properties.data.properties.resource_ref);
  assert.ok(schema.properties.data.properties.reason_code);
  assert.ok(schema.properties.data.properties.trace_id);
  for (const forbidden of ["oauth_token", "access_token", "cookie", "session_id", "post_body", "media_bytes", "private_key"]) {
    assert.ok(!schema.properties.data.properties[forbidden], "forbidden field added: " + forbidden);
  }
});

test("continuity producers remain inside the ten-node registry", () => {
  const producers = schema.properties.producer.enum;
  assert.ok(producers.includes("main"));
  assert.ok(producers.includes("video-worker"));
  assert.equal(new Set(producers).size, 10);
});
