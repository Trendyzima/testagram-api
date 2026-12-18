import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const architecture = readJson("contracts/registry/six-repository-architecture.json");
const openapi = readFileSync("contracts/openapi/testagram-v1.yaml", "utf8");
const routes = readJson("contracts/route-inventory/backend-public-routes.json");
const sources = readJson("contracts/sources.lock.json");

assert.equal(architecture.architecture, "testagram-six-repository-no-vps");
assert.equal(architecture.runtime.repository, "Trendyzima/blogger-and-GitHub-");
assert.equal(architecture.runtime.vps_required, false);
assert.equal(architecture.runtime.public_media_binary_authority, "Blogger");
assert.equal(architecture.runtime.native_video_playback.youtube_required, false);
assert.equal(architecture.runtime.native_video_playback.youtube_fallback, false);
assert.equal(architecture.repositories.length, 6);
assert.ok(architecture.repositories.some((item) => item.full_name === "Trendyzima/testagram-flutter-client-"));
assert.ok(architecture.repositories.some((item) => item.full_name === "Trendyzima/actions-rank"));
assert.ok(architecture.repositories.some((item) => item.full_name === "Trendyzima/testagram-api"));
assert.ok(!/^  \/api\/video\//m.test(openapi), "retired creator/HLS video routes must not be published");
assert.ok(openapi.includes("https://api.blueski.top"), "OpenAPI must use the authoritative Main Worker custom domain");
assert.ok(!openapi.includes("https://api.flixnet.testagram.site"), "retired API hostname must not be published");
assert.ok(!openapi.includes("https://api.testagram.site"), "obsolete API hostname must not be published");
assert.ok(!/^  \/api\/auth\//m.test(openapi), "retired native email/password routes must not be published");
assert.ok(openapi.includes("Google OIDC"), "Main Google OIDC mobile authentication must be documented");
assert.equal(routes.sourceRef, sources.repositories.main.ref, "route inventory must pin the same accepted Main source as the source lock");
assert.ok(routes.routes.some((item) => item.method === "POST" && item.path === "/api/mobile/auth/exchange" && item.status === "contracted"));
assert.ok(routes.routes.some((item) => item.method === "POST" && item.path === "/api/media/upload-session" && item.status === "contracted"));
assert.ok(!routes.routes.some((item) => item.path.startsWith("/internal/cdn/") || item.path.startsWith("/v1/feed/")),
  "legacy CDN and feed service routes must not appear in the current route inventory");
assert.ok(!routes.routes.some((item) => item.path.startsWith("/api/video/")), "retired video routes must not remain active");
assert.ok(routes.routes.some((item) => item.method === "GET" && item.path === "/api/public/videos" && item.status === "contracted"));
const expectedPeerPins = {
  "main": [
    "Trendyzima/blogger-and-GitHub-",
    "3169a3bf4bcd72ef6638e9d38209aef963dca443"
  ],
  "flutter-client": [
    "Trendyzima/testagram-flutter-client-",
    "5dfbe8faa84e14f7b58ec9d8e6dd97f0f9002599"
  ],
  "actions-rank": [
    "Trendyzima/actions-rank",
    "0eb24f9791a7fdca7b0a61ae2048be2948b6b65b"
  ],
  "federation": [
    "Trendyzima/federation",
    "7020bc4e1185d978b1ad7419e9f64d0c0b974585"
  ],
  "cdn": [
    "Trendyzima/cdn-",
    "b97ec1b44b9552dbd4fa3ed508e5e80cfce5d447"
  ]
};
assert.deepEqual(Object.keys(sources.repositories).sort(), Object.keys(expectedPeerPins).sort(),
  "Only the five approved peer repositories may be source-pinned; retired backend/data-centre/algorithm repositories are forbidden.");
for (const [id, [fullName, ref]] of Object.entries(expectedPeerPins)) {
  assert.equal(sources.repositories[id].fullName, fullName, id + " repository identity drifted");
  assert.equal(sources.repositories[id].ref, ref, id + " must pin the accepted immutable mainline SHA");
  assert.match(ref, /^[a-f0-9]{40}$/, id + " source pin must be an immutable SHA");
  assert.ok(sources.repositories[id].sourcePaths.length > 0, id + " must declare contract-critical source paths");
}
assert.equal(sources.repositories["actions-rank"].mainIntegratedRef, "61c2871284063b299c9eb8cbc30539737be700ec",
  "Main's Actions Rank integration must remain on the reviewed v88 contract pin until deliberately upgraded");
assert.equal(sources.repositories.federation.mainIntegratedRef, "7020bc4e1185d978b1ad7419e9f64d0c0b974585",
  "Main's Federation integration must remain on the reviewed protocol package pin until deliberately upgraded");
assert.equal(architecture.runtime.mobile_auth.authority, "Main Worker and Cloudflare D1");
assert.equal(architecture.runtime.mobile_auth.callback, "testagram://oauth/callback");
for (const route of [
  "/auth/google/mobile/start:",
  "/api/mobile/auth/exchange:",
  "/api/mobile/auth/refresh:",
  "/api/mobile/auth/logout:",
  "/api/mobile/auth/session:",
]) assert.ok(openapi.includes(route), "Main mobile OAuth route is missing from OpenAPI: " + route);
assert.ok(openapi.includes("testagramMobileBearer:"), "Opaque mobile bearer scheme is missing from OpenAPI.");
assert.ok(openapi.includes("MainMobileSessionTokens:"), "Mobile token response schema is missing from OpenAPI.");
console.log("Six-repository architecture passed: Main is the only runtime, Blogger is canonical public media, and no VPS/video-service dependency is active.");
