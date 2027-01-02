import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const schema = JSON.parse(readFileSync(new URL("../contracts/events/platform-service-webhook-v1.schema.json", import.meta.url), "utf8"));
const registry = JSON.parse(readFileSync(new URL("../contracts/registry/ten-repository-architecture.json", import.meta.url), "utf8"));
const docs = readFileSync(new URL("../docs/PLATFORM_SERVICE_WEBHOOK_CONTRACT_V1.md", import.meta.url), "utf8");

test("platform webhook v1 has strict versioned envelope and bounded metadata", () => {
  assert.equal(schema.properties.version.const, 1);
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.required, ["version", "id", "producer", "type", "created_at", "correlation_id", "data"]);
  assert.equal(schema.properties.data.additionalProperties, false);
  assert.equal(schema.properties.data.maxProperties, 14);
  assert.equal(schema.properties.data.properties.resource_url.pattern, "^https://");
});

test("every integrated service organ has an explicit producer identity", () => {
  const producers = schema.properties.producer.enum;
  assert.equal(producers.length, 10);
  assert.deepEqual(new Set(producers), new Set(["main","flutter","api-contracts","actions-rank","federation","cdn-compat","algorithm","community-notes","video-worker","federated-content"]));
  assert.deepEqual(registry.platformServiceEventContract.producers, producers);
});

test("webhook delivery contract separates ActivityPub, GitHub control-plane and service events", () => {
  assert.ok(docs.includes("exact-raw-body") || docs.includes("exact raw body"));
  assert.ok(docs.includes("ActivityPub"));
  assert.ok(docs.includes("GitHub Actions"));
  assert.ok(docs.includes("durable outbox"));
  assert.ok(docs.includes("dead-letter"));
  assert.ok(docs.includes("media bytes"));
  assert.equal(registry.federationEventContract.protocolLibraryPullRequest, "https://github.com/Trendyzima/federation/pull/85");
});
