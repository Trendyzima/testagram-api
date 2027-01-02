import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const spec = readFileSync(resolve("contracts/openapi/testagram-v1.yaml"), "utf8");
const inventory = JSON.parse(readFileSync(resolve("contracts/route-inventory/backend-public-routes.json"), "utf8"));
const sources = JSON.parse(readFileSync(resolve("contracts/sources.lock.json"), "utf8"));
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
  ["POST", "/api/blogs/sync"],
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

test("Main curation routes are contracted for native Lists and Starter Packs workspaces", () => {
  const expected = [
    ["GET", "/api/curation"],
    ["POST", "/api/lists"],
    ["DELETE", "/api/lists/{listId}"],
    ["POST", "/api/lists/{listId}/members"],
    ["DELETE", "/api/lists/{listId}/members"],
    ["POST", "/api/starter-packs"],
    ["DELETE", "/api/starter-packs/{packId}"],
    ["POST", "/api/starter-packs/{packId}/follow"],
  ];
  for (const [method, path] of expected) {
    const route = inventory.routes.find(item => item.method === method && item.path === path);
    assert.equal(route?.status, "contracted", method + " " + path + " must be contracted before native adoption");
    assert.ok(route.reason && route.reason.length >= 40, "curation route must document authorization and visibility semantics");
    assert.ok(operations.has(method + " " + normalize(path)), "OpenAPI missing curation operation " + method + " " + path);
  }
  const curationStart = spec.indexOf("  /api/curation:");
  const curationEnd = spec.indexOf("  /api/bookmarks:", curationStart);
  assert.ok(curationStart >= 0 && curationEnd > curationStart, "Main curation operations must be documented together");
  const curation = spec.slice(curationStart, curationEnd);
  assert.ok(curation.toLowerCase().includes("private lists are returned only to their owner"));
  assert.ok(curation.toLowerCase().includes("bidirectionally blocked accounts"));
  assert.ok(curation.toLowerCase().includes("never grants access to private profiles or feeds"));
});

test("Blogger post sync contract is owner-scoped and uses Main's shared resumable ingestion engine", () => {
  const route = inventory.routes.find(item => item.method === "POST" && item.path === "/api/blogs/sync");
  assert.equal(route?.status, "contracted");
  assert.ok(route.reason && route.reason.length >= 40);
  const start = spec.indexOf("  /api/blogs/sync:");
  const end = spec.indexOf("  /api/blogs/sync-status:", start);
  assert.ok(start >= 0 && end > start);
  const operation = spec.slice(start, end);
  assert.ok(operation.includes("- testagramBearer: []"));
  assert.ok(operation.includes("- testagramWebSession: []"));
  for (const status of ["200", "202", "401", "409", "429", "503"]) {
    assert.ok(operation.includes("'" + status + "':"), "missing Blogger post-sync status " + status);
  }
  assert.ok(operation.includes("BloggerSyncTriggerResponse"));
  assert.ok(spec.includes("BloggerSyncTriggerResponse:"));
  for (const path of ["worker/index.ts", "src/main.tsx", "tool/test_blogger_auto_discovery.mjs"]) {
    assert.ok(sources.repositories.main.sourcePaths.includes(path), "Main source lock is missing " + path);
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


test("Stories routes are contracted against the exact merged Main implementation", () => {
  const acceptedMain = "afc7865acf18dfd14069c313fe37f7bf0c083186";
  assert.equal(inventory.sourceRef, acceptedMain);
  assert.equal(sources.repositories.main.ref, acceptedMain);
  assert.equal(inventory.candidateSourceRef, null);
  assert.equal(sources.repositories.main.candidateRef, null);
  assert.deepEqual(sources.repositories.main.candidateSourcePaths, []);
  const expected = [
    ["GET", "/api/stories"],
    ["POST", "/api/stories"],
    ["POST", "/api/stories/view"],
    ["POST", "/api/stories/reaction"],
    ["DELETE", "/api/stories/reaction"],
    ["GET", "/api/stories/{storyId}"],
    ["GET", "/api/stories/{storyId}/viewers"],
    ["DELETE", "/api/stories/{storyId}"],
    ["GET", "/api/stories/archive"],
    ["POST", "/api/stories/archive"],
    ["DELETE", "/api/stories/archive"],
  ];
  for (const [method, path] of expected) {
    const route = inventory.routes.find(item => item.method === method && item.path === path);
    assert.equal(route?.status, "contracted", method + " " + path + " must be released only after Main merge");
    assert.ok(route.reason && route.reason.length >= 40, "Story route must record its security and lifecycle semantics");
    assert.ok(operations.has(method + " " + normalize(path)), "OpenAPI missing contracted operation " + method + " " + path);
  }
  for (const path of [
    "src/stories.tsx",
    "src/stories.css",
    "worker/migrations/20261229_ephemeral_stories.sql",
    "worker/migrations/20261229_story_archive.sql",
    "tool/test_stories_contract.mjs",
    "tool/test_mutes_contract.mjs",
    "tool/test-settings-hub.mjs",
  ]) {
    assert.ok(sources.repositories.main.sourcePaths.includes(path), "Main source lock is missing " + path);
  }
  assert.equal(inventory.candidateRoutes, undefined, "Merged Main Stories must not remain candidate-only");
  assert.match(spec, /MainStory:/);
  assert.match(spec, /followers-only Stories are text-only/);
  assert.match(spec, /bilateral block exclusions/);
  assert.match(spec, /idempotent per viewer and Story/);
  assert.match(spec, /explicitly archived by their creator/);
  assert.match(spec, /owner-only after the normal 24-hour feed expiry/);
  assert.match(spec, /creator's private archive/);
  assert.match(spec, /stable keyset pagination/);
  assert.match(spec, /Story archive/);
  assert.match(spec, /Only the Story owner can remove an active Story/);
});


test("private bookmark collections are contracted against merged Main", () => {
  const expected = [
    ["GET", "/api/bookmarks"],
    ["POST", "/api/bookmarks"],
    ["DELETE", "/api/bookmarks"],
    ["GET", "/api/bookmark-collections"],
    ["POST", "/api/bookmark-collections"],
    ["GET", "/api/bookmark-collections/{collectionId}"],
    ["PATCH", "/api/bookmark-collections/{collectionId}"],
    ["DELETE", "/api/bookmark-collections/{collectionId}"],
    ["GET", "/api/bookmark-collections/{collectionId}/items"],
    ["POST", "/api/bookmark-collections/{collectionId}/items"],
    ["DELETE", "/api/bookmark-collections/{collectionId}/items"],
  ];
  for (const [method, path] of expected) {
    const route = inventory.routes.find(item => item.method === method && item.path === path);
    assert.equal(route?.status, "contracted", method + " " + path + " must be contracted only after Main merge");
    assert.ok(route.reason && route.reason.length >= 40, "Bookmark collection route must document owner/privacy semantics");
    assert.ok(operations.has(method + " " + normalize(path)), "OpenAPI missing bookmark collection operation " + method + " " + path);
  }
  for (const path of [
    "src/bookmark-collections.tsx",
    "src/bookmark-collections.css",
    "worker/migrations/20261229_private_bookmark_collections.sql",
    "tool/test_private_bookmark_collections.mjs",
    "tool/test_bookmark_collections_ui.mjs",
  ]) assert.ok(sources.repositories.main.sourcePaths.includes(path), "Main source lock is missing merged bookmark collection source " + path);
  assert.match(spec, /BookmarkCollection/);
  assert.match(spec, /private collection/);
});

test("member and keyword mute controls are contracted with private ownership semantics", () => {
  const expected = [
    ["GET", "/api/mutes"],
    ["POST", "/api/mutes"],
    ["DELETE", "/api/mutes"],
    ["POST", "/api/mutes/keywords"],
    ["DELETE", "/api/mutes/keywords"],
  ];
  for (const [method, path] of expected) {
    const route = inventory.routes.find(item => item.method === method && item.path === path);
    assert.equal(route?.status, "contracted", method + " " + path + " must be part of the reviewed public contract");
    assert.ok(route.reason && route.reason.length >= 40);
    assert.ok(operations.has(method + " " + normalize(path)), "OpenAPI missing " + method + " " + path);
  }
  assert.match(spec, /MainMutedUser:/);
  assert.match(spec, /MainMutedKeyword:/);
  assert.match(spec, /Muting is private/);
  assert.match(spec, /does not unfollow either account/);
  assert.match(spec, /up to 100 distinct muted keywords/);
  assert.match(spec, /500-account mute limit/);
  assert.match(spec, /request body exceeds 2 KB/);
});
