import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../../../contracts/schemas/", import.meta.url);
function readSchema(name) {
  const schema = JSON.parse(readFileSync(new URL(name, root), "utf8"));
  assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
  assert.equal(schema.additionalProperties, false);
  return schema;
}

test("AT identity schema keeps external DIDs and handles separate", () => {
  const schema = readSchema("atproto-identity-v1.schema.json");
  assert.deepEqual(schema.required, ["did", "handle"]);
  assert.match(schema.properties.did.pattern, /^\^did:/);
});

test("AT label schema requires issuer, subject, value and creation timestamp", () => {
  const schema = readSchema("atproto-label-v1.schema.json");
  assert.deepEqual(schema.required, ["ver", "src", "uri", "val", "cts"]);
  assert.equal(schema.properties.ver.const, 1);
  assert.equal(schema.properties.neg.type, "boolean");
  assert.equal(schema.properties.exp.format, "date-time");
});

test("feed generator discovery distinguishes DID-resolved service endpoint from record fields", () => {
  const schema = readSchema("atproto-feed-generator-v1.schema.json");
  assert.ok(schema.description.includes("resolved from the feed generator DID document"));
  assert.equal(schema.properties.serviceEndpoint.pattern, "^https://");
  assert.equal(schema.properties.displayName.maxLength, 24);
});

test("moderation preferences are bounded and deduplicated", () => {
  const schema = readSchema("atproto-moderation-preferences-v1.schema.json");
  for (const field of ["labelers", "mutedAccounts", "blockedAccounts"]) {
    assert.equal(schema.properties[field].maxItems, 100);
    assert.equal(schema.properties[field].uniqueItems, true);
  }
});
