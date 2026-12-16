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
assert.ok(!routes.routes.some((item) => item.path.startsWith("/api/video/")), "retired video routes must not remain active");
assert.ok(routes.routes.some((item) => item.method === "GET" && item.path === "/api/public/videos" && item.status === "contracted"));
assert.ok(sources.repositories["flutter-client"].ref.match(/^[a-f0-9]{40}$/), "Flutter source must be pinned to an immutable SHA");
console.log("Six-repository architecture passed: Main is the only runtime, Blogger is canonical public media, and no VPS/video-service dependency is active.");
