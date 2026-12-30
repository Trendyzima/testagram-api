import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const sourceArg = process.env.TESTAGRAM_MAIN_WORKER_SOURCE;
assert.ok(
  sourceArg,
  "Set TESTAGRAM_MAIN_WORKER_SOURCE to the candidate Main worker/index.ts path.",
);
const workerPath = resolve(process.cwd(), sourceArg);
const worker = readFileSync(workerPath, "utf8");
const federationWorkerPath = resolve(dirname(workerPath), "federation.ts");
const federationWorker = readFileSync(federationWorkerPath, "utf8");
const emailAuthWorkerPath = resolve(dirname(workerPath), "email-auth.ts");
const emailAuthWorker = readFileSync(emailAuthWorkerPath, "utf8");
const inventory = JSON.parse(
  readFileSync("contracts/route-inventory/backend-public-routes.json", "utf8"),
);
const openapi = readFileSync("contracts/openapi/testagram-v1.yaml", "utf8");
const contracted = inventory.routes.filter((route) => route.status === "contracted");
const paths = openapi
  .split("\n")
  .filter((line) => line.startsWith("  /") && line.endsWith(":"))
  .map((line) => line.slice(2, -1));

const contractedPaths = new Set(contracted.map((route) => route.path));
assert.equal(
  contractedPaths.size,
  paths.length,
  "Every public OpenAPI path must be represented by contracted route operations.",
);
for (const path of paths) {
  assert.ok(
    contracted.some((route) => route.path === path),
    "OpenAPI route is absent from the contracted route inventory: " + path,
  );
}
for (const route of contracted) {
  const token = 'p==="' + route.path + '"';
  const spacedToken = 'p === "' + route.path + '"';
  const emailAuthRoute = route.path.startsWith("/api/auth/") &&
    (emailAuthWorker.includes('case "' + route.path + '":') ||
      (route.method === "GET" && emailAuthWorker.includes('path === "' + route.path + '"')));
  const federationRoute = route.path.startsWith("/api/federation/") &&
    federationWorker.includes('path === "' + route.path + '"') &&
    federationWorker.includes('request.method === "' + route.method + '"');
  const storyViewerRoute = route.path === "/api/stories/{storyId}/viewers" &&
    route.method === "GET" &&
    worker.includes("story-viewers-read:") &&
    worker.includes("viewers:page.map") &&
    worker.includes("ORDER BY sv.viewed_at DESC,sv.viewer_id DESC LIMIT ?");
  const storyDetailRoute = route.path === "/api/stories/{storyId}" &&
    route.method === "GET" &&
    worker.includes(String.raw`if(p.match(/^\/api\/stories\/`) &&
    worker.includes("WHERE s.id=? AND s.status='active' AND s.expires_at>CURRENT_TIMESTAMP");
  const bookmarkCollectionRoute = route.path.startsWith("/api/bookmark-collections/{collectionId}") &&
    worker.includes('const bookmarkCollectionMatch=p.match(/^\\/api\\/bookmark-collections\\/([A-Za-z0-9_-]{1,80})(\\/items)?$/);') &&
    worker.includes((route.path.endsWith("/items") ? "if(isItems&&r.method===\"" : "if(!isItems&&r.method===\"") + route.method + "\")");
  const storyDeleteRoute = route.path === "/api/stories/{storyId}" &&
    route.method === "DELETE" &&
    worker.includes('if(p.startsWith("/api/stories/")&&r.method==="DELETE")') &&
    worker.includes("UPDATE stories SET status='removed' WHERE id=? AND user_id=? AND status='active'") &&
    worker.includes("DELETE FROM story_archives WHERE user_id=? AND story_id=?");
  const socialListRoute = route.path.startsWith("/api/lists/{listId}") &&
    worker.includes('if(p.startsWith("/api/lists/"))') &&
    (route.path.endsWith("/members")
      ? worker.includes('if(action==="members"&&(r.method==="POST"||r.method==="DELETE"))') &&
        (route.method === "POST" || route.method === "DELETE")
      : route.method === "DELETE" && worker.includes('if(r.method==="DELETE"&&!action)'));
  const starterPackRoute = route.path.startsWith("/api/starter-packs/{packId}") &&
    worker.includes('if(p.startsWith("/api/starter-packs/"))') &&
    (route.path.endsWith("/follow")
      ? route.method === "POST" && worker.includes('if(action==="follow"&&r.method==="POST")')
      : route.method === "DELETE" && worker.includes('if(r.method==="DELETE"&&!action)'));
  const customFeedBlockSafety =
    worker.includes("NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=? AND b.blocked_id=f.owner_id) OR (b.blocker_id=f.owner_id AND b.blocked_id=?))") &&
    worker.includes("SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?) LIMIT 1") &&
    worker.split("DELETE FROM custom_feed_follows WHERE user_id=? AND feed_id IN (SELECT id FROM custom_feeds WHERE owner_id=?)").length - 1 >= 2;
  const creatorMonetizationReviewRoute =
    route.path === "/api/moderation/creator-monetization/{content_key}/review" &&
    route.method === "POST" &&
    worker.includes('p.startsWith("/api/moderation/creator-monetization/")') &&
    worker.includes('if(!isModerator(me,e))return json({error:"Moderator access required"},403)');
  const creatorMonetizationContentRoute =
    route.path === "/api/creator/monetization/content/{content_key}" &&
    route.method === "PATCH" &&
    worker.includes('p.startsWith("/api/creator/monetization/content/")');
  const customFeedFollowRoute = route.path === "/api/custom-feeds/{feedId}/follow" &&
    worker.includes('if(p.startsWith("/api/custom-feeds/"))') &&
    worker.includes('if(action==="follow"&&(r.method==="POST"||r.method==="DELETE"))') &&
    customFeedBlockSafety &&
    (route.method === "POST" || route.method === "DELETE");
  assert.ok(
    worker.includes(token) || worker.includes(spacedToken) || emailAuthRoute || federationRoute || storyViewerRoute || storyDetailRoute || bookmarkCollectionRoute || storyDeleteRoute || socialListRoute || starterPackRoute || customFeedFollowRoute || creatorMonetizationContentRoute || creatorMonetizationReviewRoute,
    "The candidate Main Worker does not implement contracted route " +
      route.method + " " + route.path,
  );
}
const messageSendGate = inventory.routes.find(
  (route) => route.method === "POST" && route.path === "/api/messages",
);
assert.ok(messageSendGate, "The message-send gate must remain explicit in the route inventory.");
assert.equal(
  messageSendGate.status,
  "registered-only",
  "Message sending must not become a public API before client-side E2EE is ready.",
);
assert.ok(
  messageSendGate.reason.includes("E2EE_NOT_READY") &&
    worker.includes("E2EE_NOT_READY"),
  "Main must fail closed with E2EE_NOT_READY until verified device keys and client-side encryption are implemented.",
);
const messagesPathStart = openapi.indexOf("  /api/messages:");
assert.notEqual(messagesPathStart, -1, "The metadata-only GET messages route must remain contracted.");
const nextMessagesPath = openapi.indexOf("\n  /", messagesPathStart + 1);
const messagesPathBlock = openapi.slice(
  messagesPathStart,
  nextMessagesPath === -1 ? openapi.length : nextMessagesPath,
);
assert.ok(
  !/^\s+post:/m.test(messagesPathBlock),
  "POST /api/messages must not be published in OpenAPI while E2EE_NOT_READY is active.",
);
assert.ok(
  worker.includes("function platformBloggerBlogId") ||
    worker.includes("platformBloggerBlogId("),
  "Main must retain the explicit member-owned Blogger destination boundary.",
);
assert.ok(
  !worker.includes("/api/social/posts") && !worker.includes("/api/feed/home"),
  "The candidate Main Worker must not restore retired competing Backend API paths.",
);
const mediaRouteStart = worker.indexOf('if(p.startsWith("/media/")');
const mediaRouteEnd = worker.indexOf('if(p==="/api/upload"', mediaRouteStart);
assert.ok(mediaRouteStart >= 0 && mediaRouteEnd > mediaRouteStart, "Main must expose its verified Blogger media reference route.");
const mediaRoute = worker.slice(mediaRouteStart, mediaRouteEnd);
for (const token of ["storage_provider", "parseBloggerMediaUrl(asset.media_url)", "parseBloggerNativeVideoEmbedUrl(asset.media_url)", "status:302", "location:target.href"]) {
  assert.ok(mediaRoute.includes(token), "Blogger media route is missing direct-origin behavior: " + token);
}
for (const forbidden of ["await fetch(", "upstream.body", "proxyBloggerVideo"]) {
  assert.ok(!mediaRoute.includes(forbidden), "Cloudflare must not relay Blogger media bytes: " + forbidden);
}
const mediaSchema = readFileSync(resolve(dirname(workerPath), "schema.sql"), "utf8");
const mediaTableStart = mediaSchema.indexOf("CREATE TABLE IF NOT EXISTS media_assets(");
const mediaTableEnd = mediaSchema.indexOf(");", mediaTableStart);
const mediaTable = mediaSchema.slice(mediaTableStart, mediaTableEnd);
assert.ok(mediaTable.includes("storage_provider TEXT NOT NULL DEFAULT 'blogger' CHECK(storage_provider='blogger')"), "D1 media catalogue must constrain binary origin to Blogger.");
assert.ok(!/CREATE TABLE IF NOT EXISTS\s+media_(?:blobs|objects|binary)/i.test(mediaSchema), "D1 must not create a media-binary storage table.");
const wrangler = readFileSync(resolve(dirname(workerPath), "../wrangler.toml"), "utf8");
assert.ok(!/^\s*\[\[r2_buckets\]\]/m.test(wrangler), "Main Worker must not bind R2 for creator media.");
assert.ok(!/^\s*\[\[buckets\]\]/m.test(wrangler), "Main Worker must not bind an object store for creator media.");
const activityPub = readFileSync(
  "contracts/protocols/activitypub-main-worker-v1.yaml",
  "utf8",
);
const activityPubPaths = activityPub
  .split("\n")
  .filter((line) => line.startsWith("  /") && line.endsWith(":"))
  .map((line) => line.slice(2, -1));
assert.ok(activityPubPaths.length >= 20, "The active ActivityPub contract must include the Main protocol surface.");
for (const path of activityPubPaths) {
  if (path.includes("{actor_id}")) {
    assert.ok(
      federationWorker.includes(String.raw`const actorMatch = /^\/ap\/actors\/`),
      "Main Worker actor collection route is missing for " + path,
    );
  } else if (path === "/inbox") {
    assert.ok(federationWorker.includes('path === "/inbox"'), "Main Worker default inbox route is missing.");
  } else {
    assert.ok(
      federationWorker.includes('path === "' + path + '"'),
      "Main Worker does not implement the active ActivityPub route " + path,
    );
  }
}
console.log(
  "Main Worker contract consumer gate passed: " +
    contracted.length +
    " centrally contracted routes are implemented by " +
    workerPath,
);
