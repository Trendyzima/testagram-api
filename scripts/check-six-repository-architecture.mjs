import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const architecture = readJson("contracts/registry/six-repository-architecture.json");
const mediaAuthority = readJson("contracts/registry/six-repository-media-authority.json");
const openapi = readFileSync("contracts/openapi/testagram-v1.yaml", "utf8");
const routes = readJson("contracts/route-inventory/backend-public-routes.json");
const sources = readJson("contracts/sources.lock.json");

const expected = {
  main: "Trendyzima/blogger-and-GitHub-",
  "flutter-client": "Trendyzima/testagram-flutter-client-",
  "api-contracts": "Trendyzima/testagram-api",
  "actions-rank": "Trendyzima/actions-rank",
  federation: "Trendyzima/federation",
  cdn: "Trendyzima/cdn-",
};
assert.equal(architecture.architecture, "testagram-six-repository-no-vps");
assert.equal(architecture.runtime.repository, expected.main);
assert.equal(architecture.runtime.vps_required, false);
assert.equal(architecture.runtime.public_media_binary_authority, "Blogger");
assert.equal(architecture.runtime.native_video_playback.youtube_required, false);
assert.equal(architecture.runtime.native_video_playback.youtube_fallback, false);
assert.deepEqual(architecture.repositories.map((item) => item.full_name).sort(), Object.values(expected).sort());
assert.deepEqual(Object.keys(sources.repositories).sort(), Object.keys(expected).sort());
for (const [key, fullName] of Object.entries(expected)) {
  const pin = sources.repositories[key];
  assert.equal(pin.fullName, fullName, key + " source pin points at the wrong repository");
  assert.match(pin.ref, /^[a-f0-9]{40}$/, key + " source pin must be an immutable commit SHA");
  assert.ok(Array.isArray(pin.sourcePaths) && pin.sourcePaths.length > 0, key + " source pin must identify reviewed contract files");
}
assert.ok(!JSON.stringify(sources).match(/Testagram-backend-|Testagram-data-centre-|federated-content|the-algorithm/), "Retired repositories must not remain in the accepted source lock");
assert.deepEqual(Object.keys(mediaAuthority.repositories).sort(), Object.values(expected).sort());
assert.equal(routes.sourceRepository, expected.main);
assert.equal(routes.sourceRef, sources.repositories.main.ref, "Route inventory must pin the accepted Main commit");
assert.ok(!/^  \/api\/video\//m.test(openapi), "retired creator/HLS video routes must not be published");
assert.ok(!routes.routes.some((item) => item.path.startsWith("/api/video/")), "retired video routes must not remain active");
assert.ok(routes.routes.some((item) => item.method === "GET" && item.path === "/api/public/videos" && item.status === "contracted"));
const mobileRoutes = [
  ["GET", "/auth/google/mobile/start"],
  ["POST", "/api/mobile/auth/exchange"],
  ["POST", "/api/mobile/auth/refresh"],
  ["POST", "/api/mobile/auth/logout"],
  ["GET", "/api/mobile/auth/session"],
];
for (const [method, path] of mobileRoutes) {
  assert.ok(routes.routes.some((item) => item.method === method && item.path === path && item.status === "contracted"), "Main mobile route missing from route inventory: " + method + " " + path);
  assert.ok(openapi.includes(path + ":"), "Main mobile route missing from OpenAPI: " + path);
}
assert.equal(architecture.runtime.mobile_auth.authority, "Main Worker and Cloudflare D1");
assert.equal(architecture.runtime.mobile_auth.callback, "testagram://oauth/callback");
assert.ok(openapi.includes("testagramMobileBearer:"), "Opaque mobile bearer scheme is missing from OpenAPI.");
assert.ok(openapi.includes("MainMobileSessionTokens:"), "Mobile token response schema is missing from OpenAPI.");
console.log("Six-repository architecture passed: six current immutable pins, Main-owned mobile auth routes, Blogger-only media authority and no VPS/video-service runtime.");
