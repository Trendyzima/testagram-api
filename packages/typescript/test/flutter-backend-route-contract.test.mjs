import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const spec = readFileSync(resolve(root, "contracts/openapi/testagram-v1.yaml"), "utf8");
const inventory = JSON.parse(readFileSync(resolve(root, "contracts/route-inventory/backend-public-routes.json"), "utf8"));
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

const required = [
  ["GET", "/api/feed/public"],
  ["GET", "/api/video/channels/{channel_id}"],
  ["GET", "/api/social/posts/{post_id}/poll"],
  ["GET", "/api/social/posts/{post_id}/reaction"],
  ["GET", "/api/social/posts/{post_id}/reposts"],
  ["DELETE", "/api/threads/{thread_id}"],
  ["GET", "/api/threads/{thread_id}/likes"],
  ["GET", "/api/threads/{thread_id}/likes/state"],
  ["GET", "/api/threads/{thread_id}/reposts"],
  ["GET", "/api/threads/{thread_id}/reposts/state"],
  ["POST", "/api/threads/likes/states"],
  ["POST", "/api/threads/reposts/states"],
  ["POST", "/api/threads/bookmarks/states"],
  ["GET", "/api/social/history"],
  ["POST", "/api/social/history"],
  ["DELETE", "/api/social/history"],
  ["POST", "/api/media/list"],
  ["POST", "/api/media/private-download-url"],
];

test("every registered-only route has a reviewed non-client disposition", () => {
  const allowed = new Set([
    "not_client_adopted",
    "cross_organ_protocol",
    "provider_callback",
    "operational_probe",
    "internal_service",
    "legacy_alias",
    "staff_only",
  ]);
  const registeredOnly = inventory.routes.filter((route) => route.status === "registered-only");
  assert.equal(registeredOnly.length, 30, "review the route disposition inventory when the count changes");
  for (const route of registeredOnly) {
    assert.ok(allowed.has(route.disposition), "missing or unknown disposition for " + route.method + " " + route.path);
    assert.ok(typeof route.reason === "string" && route.reason.trim().length >= 20,
      "route requires an explicit rationale: " + route.method + " " + route.path);
    assert.ok(!operations.has(route.method + " " + normalize(route.path)),
      "registered-only route must not be published in OpenAPI: " + route.method + " " + route.path);
  }
});

test("Flutter runtime operations are promoted into the public OpenAPI contract", () => {
  for (const [method, path] of required) {
    const operation = method + " " + normalize(path);
    const entry = inventory.routes.find((route) => route.method === method && normalize(route.path) === normalize(path));
    assert.ok(entry, "route inventory is missing " + operation);
    assert.equal(entry.status, "contracted", operation + " must be contracted only after specification");
    assert.ok(operations.has(operation), "public OpenAPI is missing " + operation);
  }
});


const flutterBackendApi = readFileSync(
  resolve(root, "source-repos/flutter-client/lib/core/backend_api.dart"),
  "utf8",
);
const normalizeClientPath = (path) => path
  .replace(/\$\{[^}]+\}/g, "{}")
  .replace(/\{[^}]+\}/g, "{}")
  .replace(/\$[A-Za-z_]\w*/g, "{}");
const directClientRequests = [...flutterBackendApi.matchAll(
  /_request\(\s*['"]([A-Z]+)['"]\s*,\s*baseUri\.resolve\((['"])([^'"]+)\2/g,
)].map((match) => ({ method: match[1], path: normalizeClientPath(match[3]) }));

test("every direct Flutter BackendApi request is registered and contracted", () => {
  assert.ok(directClientRequests.length >= 100,
    "BackendApi route scan unexpectedly found too few direct requests");
  for (const request of directClientRequests) {
    const operation = request.method + " " + request.path;
    const entry = inventory.routes.find((route) =>
      route.method === request.method &&
      normalize(route.path) === request.path);
    assert.ok(entry, "Backend route inventory is missing Flutter request " + operation);
    assert.equal(entry.status, "contracted",
      "Flutter must not call registered-only Backend route " + operation);
    assert.ok(operations.has(operation),
      "Public OpenAPI is missing Flutter request " + operation);
  }
});

const flutterCheckoutScript = readFileSync(resolve(root, "scripts/checkout-contract-sources.sh"), "utf8");
test("Flutter sparse checkout includes the pinned list, thread and video feature trees", () => {
  for (const directory of ["lib/features/lists", "lib/features/threads", "lib/features/video"]) {
    assert.ok(flutterCheckoutScript.includes('"' + directory + '"'), "sparse checkout is missing " + directory);
  }
});
