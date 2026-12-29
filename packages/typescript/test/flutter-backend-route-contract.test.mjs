import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const spec = readFileSync(resolve("contracts/openapi/testagram-v1.yaml"), "utf8");
const inventory = JSON.parse(readFileSync(resolve("contracts/route-inventory/backend-public-routes.json"), "utf8"));
const normalize = (path) => path.replace(/\{[^}]+\}/g, "{}");
const operations = new Set();
const pathEntries = [...spec.matchAll(/^  (\/[^:\n]+):\n/gm)];

for (let i = 0; i < pathEntries.length; i += 1) {
  const path = normalize(pathEntries[i][1]);
  const end = pathEntries[i + 1]?.index ?? spec.length;
  const block = spec.slice(pathEntries[i].index, end);
  for (const method of ["get", "post", "put", "patch", "delete", "head", "options"]) {
    if (new RegExp("^    " + method + ":", "m").test(block)) {
      operations.add(method.toUpperCase() + " " + path);
    }
  }
}

const mainBloggerOperations = [
  ["GET", "/api/me"],
  ["GET", "/api/public/posts"],
  ["POST", "/api/mobile/blogger/authorization/start"],
  ["POST", "/api/blogs/refresh"],
  ["POST", "/api/posts"],
  ["POST", "/api/media/upload-session"],
  ["POST", "/api/media/upload"],
  ["POST", "/api/media/draft-sync"],
  ["GET", "/api/media/blogger-drafts"],
  ["GET", "/api/public/videos"],
  ["GET", "/api/public/blogger-video"],
];

test("Main Blogger publishing and native video operations are registered and contracted", () => {
  for (const [method, path] of mainBloggerOperations) {
    const operation = method + " " + normalize(path);
    const entry = inventory.routes.find((route) => route.method === method && normalize(route.path) === normalize(path));
    assert.ok(entry, "route inventory is missing " + operation);
    assert.equal(entry.status, "contracted", operation + " must be contracted only after specification");
    assert.ok(operations.has(operation), "public OpenAPI is missing " + operation);
  }
});

test("Blogger refresh contract accepts Main web-cookie and native bearer sessions and documents provider failures", () => {
  const start = spec.indexOf("  /api/blogs/refresh:");
  const end = spec.indexOf("  /api/blogs/sync-status:", start);
  assert.ok(start >= 0 && end > start, "Blogger refresh OpenAPI operation must exist");
  const operation = spec.slice(start, end);
  assert.ok(operation.includes("- testagramBearer: []"));
  assert.ok(operation.includes("- testagramWebSession: []"));
  for (const status of ["409", "429", "502", "503"]) assert.ok(operation.includes("'" + status + "':"), "missing Blogger refresh status " + status);
  assert.ok(operation.includes("BloggerRefreshResponse"));
  assert.ok(operation.includes("BloggerRefreshErrorResponse"));
  assert.ok(operation.includes("empty or anomalous"));
  assert.ok(spec.includes("BloggerRefreshResponse:") && spec.includes("preservedExistingConnections"));
  assert.ok(spec.includes("BloggerRefreshErrorResponse:") && spec.includes("failureStage"));
  const syncStart = spec.indexOf("  /api/blogs/sync-status:");
  const syncEnd = spec.indexOf("  /api/post-interactions:", syncStart);
  const syncOperation = spec.slice(syncStart, syncEnd);
  assert.ok(syncOperation.includes("- testagramBearer: []"));
  assert.ok(syncOperation.includes("- testagramWebSession: []"));
});

test("the shared Flutter media path does not depend on the retired video service or object-store upload routes", () => {
  assert.ok(!inventory.routes.some((route) => route.path.startsWith("/api/video/")),
    "retired /api/video routes must not remain in the public inventory");
  assert.ok(!/^  \/api\/video\//m.test(spec),
    "retired /api/video routes must not remain in public OpenAPI");
  for (const retired of ["/api/media/upload-intent", "/api/media/complete", "/api/media/attach"]) {
    assert.ok(!inventory.routes.some((route) => route.path === retired),
      "legacy object-store route must not remain contracted: " + retired);
  }
});


test("Stories routes are documented only as candidates pinned to the exact unmerged Main PR", () => {
  assert.equal(inventory.candidateRoutes?.pullRequest, 907);
  assert.equal(inventory.candidateRoutes?.sourceRef, "cf8dc3b7d407729ae57495ed1e9a6574a20f1823");
  const expected = [
    ["GET", "/api/stories"],
    ["POST", "/api/stories"],
    ["POST", "/api/stories/view"],
    ["POST", "/api/stories/reaction"],
    ["DELETE", "/api/stories/{storyId}"],
  ];
  for (const [method, path] of expected) {
    const route = inventory.candidateRoutes.routes.find(item => item.method === method && item.path === path);
    assert.equal(route?.status, "candidate", method + " " + path + " must remain candidate until Main merges");
    assert.ok(operations.has(method + " " + normalize(path)), "OpenAPI missing candidate operation " + method + " " + path);
  }
  assert.match(spec, /MainStory:/);
  assert.match(spec, /followers-only Stories are text-only/);
  assert.match(spec, /bilateral block exclusions/);
  assert.match(spec, /idempotent per viewer and Story/);
  assert.match(spec, /Only the Story owner can remove an active Story/);
});


test("Stories routes are documented only as candidates pinned to the exact unmerged Main PR", () => {
  assert.equal(inventory.candidateRoutes?.pullRequest, 907);
  assert.equal(inventory.candidateRoutes?.sourceRef, "cf8dc3b7d407729ae57495ed1e9a6574a20f1823");
  const expected = [
    ["GET", "/api/stories"],
    ["POST", "/api/stories"],
    ["POST", "/api/stories/view"],
    ["POST", "/api/stories/reaction"],
    ["DELETE", "/api/stories/{storyId}"],
  ];
  for (const [method, path] of expected) {
    const route = inventory.candidateRoutes.routes.find(item => item.method === method && item.path === path);
    assert.equal(route?.status, "candidate", method + " " + path + " must remain candidate until Main merges");
    assert.ok(operations.has(method + " " + normalize(path)), "OpenAPI missing candidate operation " + method + " " + path);
  }
  assert.match(spec, /MainStory:/);
  assert.match(spec, /followers-only Stories are text-only/);
  assert.match(spec, /bilateral block exclusions/);
  assert.match(spec, /idempotent per viewer and Story/);
  assert.match(spec, /Only the Story owner can remove an active Story/);
});
