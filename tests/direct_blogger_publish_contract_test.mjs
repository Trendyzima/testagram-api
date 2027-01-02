import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const specPath = resolve(root, "contracts/internal/openapi/direct-blogger-publish-reconcile-v1.yaml");
const spec = readFileSync(specPath, "utf8");
const hybridSpec = readFileSync(resolve(root, "contracts/internal/openapi/vps-blogger-publish-v1.yaml"), "utf8");
const requestSchema = JSON.parse(readFileSync(resolve(root, "contracts/schemas/direct-blogger-publish-reconcile-request-v1.schema.json"), "utf8"));
const responseSchema = JSON.parse(readFileSync(resolve(root, "contracts/schemas/direct-blogger-publish-reconcile-response-v1.schema.json"), "utf8"));
const attemptPattern = "^[A-Za-z0-9_-]{32,64}$";
const paths = [
  "/api/posts/direct-admit",
  "/api/posts/direct-provider-claim",
  "/api/posts/direct-provider-failure",
  "/api/posts/direct-reconcile",
];

function operationSection(path) {
  const start = spec.indexOf("  " + path + ":");
  assert.notEqual(start, -1, "missing OpenAPI path " + path);
  const candidates = [spec.indexOf("\n  /api/posts/", start + 1), spec.indexOf("\ncomponents:", start + 1)].filter(index => index >= 0);
  const end = candidates.length ? Math.min(...candidates) : spec.length;
  return spec.slice(start, end);
}

test("Route 1 duplicate preflight uses the Blogger label filter and verifies exact operation metadata", () => {
  assert.match(hybridSpec, /documented labels filter/);
  assert.match(hybridSpec, /LIVE, DRAFT/);
  assert.match(hybridSpec, /customMetaData\.blueskiPublishKey/);
});

test("all direct Blogger operations use the current Main API and session auth", () => {
  assert.match(spec, /servers:\s*\n\s*- url: https:\/\/api\.blueski\.top/);
  assert.equal((spec.match(/^    TestagramSession:$/gm) || []).length, 1);
  const operationIds = [];
  for (const path of paths) {
    const section = operationSection(path);
    assert.match(section, /security:\s*\n\s*- TestagramSession:\s*\[\]/);
    const match = section.match(/operationId:\s*([A-Za-z0-9_-]+)/);
    assert.ok(match, "missing operationId for " + path);
    operationIds.push(match[1]);
  }
  assert.equal(new Set(operationIds).size, operationIds.length, "operation IDs must be unique");
});

test("Route 2 direct Blogger publishing is text-and-links only", () => {
  assert.match(spec, /version: 1\.0\.2/);
  assert.match(spec, /direct client route is limited to published text and links/);
  assert.match(spec, /does not accept media attachments or drafts/);
  assert.match(spec, /Media posts and draft creation\\s+use the signed Route 1 VPS relay/);
  assert.match(operationSection("/api/posts/direct-admit"), /supports published text and links only/);
  assert.match(operationSection("/api/posts/direct-provider-claim"), /does not claim media attachments or drafts/);
});

test("direct route requests never send Blogger credentials or post content to Main", () => {
  const forbidden = /^\\s{16,}(access_token|accessToken|refresh_token|refreshToken|bloggerUrl|destinationUrl|postBody|content):/m;
  for (const path of paths) assert.doesNotMatch(operationSection(path), forbidden, path);
  assert.deepEqual(Object.keys(requestSchema.properties).sort(), ["blogId", "idempotencyKey", "postId"]);
  assert.deepEqual(Object.keys(responseSchema.properties).sort(), ["draft", "id", "publishStatus", "published", "route", "title", "url"]);
  assert.equal(requestSchema.$id, "https://api.blueski.top/contracts/schemas/direct-blogger-publish-reconcile-request-v1.schema.json");
  assert.equal(responseSchema.$id, "https://api.blueski.top/contracts/schemas/direct-blogger-publish-reconcile-response-v1.schema.json");
});

test("resuming a provider-started direct admission returns the original fenced attempt ID", () => {
  const admission = operationSection("/api/posts/direct-admit");
  assert.match(admission, /providerStarted:[ \t]*\n[ \t]*type: boolean/);
  assert.match(admission, /providerAttemptId:[ \t]*\n[ \t]*type: string/);
  assert.ok(admission.includes("pattern: '" + attemptPattern + "'"));
  assert.match(admission, /if:[ \t]*\n[ \t]*properties:[ \t]*\n[ \t]*providerStarted:[ \t]*\n[ \t]*const: true[\s\S]*then:[ \t]*\n[ \t]*required: \[providerAttemptId\]/);
});

test("Main-issued providerAttemptId is required in the successful claim response", () => {
  const claim = operationSection("/api/posts/direct-provider-claim");
  assert.match(claim, /required: \[claimed, providerStarted, publishStatus, route, providerAttemptId\]/);
  assert.ok(claim.includes("pattern: '" + attemptPattern + "'"));
});

test("definitive provider-failure receipts are fenced by the exact attempt ID", () => {
  const failure = operationSection("/api/posts/direct-provider-failure");
  assert.match(failure, /required: \[blogId, idempotencyKey, providerStatus, providerAttemptId\]/);
  assert.match(failure, /required: \[recorded, publishStatus, route, failureStage, upstreamStatus, providerAttemptId\]/);
  assert.ok(failure.includes("pattern: '" + attemptPattern + "'"));
  assert.match(failure, /providerStatus:[\s\S]{0,240}not:\s*\n\s*const: 408/);
});

test("the OpenAPI document has one security schema and no corruption inside regex patterns", () => {
  assert.equal((spec.match(/^    TestagramSession:$/gm) || []).length, 1);
  assert.doesNotMatch(spec, /pattern:[^\n]*\n\s+TestagramSession:/);
  assert.equal((spec.match(/pattern:/g) || []).length, 12);
});
