import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const architecture = readJson("contracts/registry/ten-repository-architecture.json");
const openapi = readFileSync("contracts/openapi/testagram-v1.yaml", "utf8");
const dartClient = readFileSync("packages/dart/lib/testagram_api.dart", "utf8");
const tsClient = readFileSync("packages/typescript/src/index.ts", "utf8");
const routes = readJson("contracts/route-inventory/backend-public-routes.json");
const sources = readJson("contracts/sources.lock.json");
const apiGovernance = readJson("contracts/registry/api-governance.json");
const videoIngestJobSchema = readJson("contracts/schemas/vps-video-ingest-job-v1.schema.json");
const videoIngestManifestSchema = readJson("contracts/schemas/vps-video-ingest-manifest-v1.schema.json");
const linkedBloggerIdentitySchema = readJson("contracts/schemas/linked-blogger-identity-v1.schema.json");
const videoIngestOpenApi = readFileSync("contracts/internal/openapi/vps-video-ingest-v1.yaml", "utf8");
const newPlatformBlueprint = readFileSync("docs/NEW_PLATFORM_ARCHITECTURE.md", "utf8");
assert.match(newPlatformBlueprint, /greenfield platform/i, "The canonical architecture must describe a new greenfield platform.");
assert.ok(newPlatformBlueprint.includes("Do not migrate, import") && newPlatformBlueprint.includes("cut over legacy platform data or services"), "The canonical architecture must prohibit legacy migration and cutover work.");

assert.equal(architecture.architecture, "blueski-new-platform-ten-organ-provider-neutral-federation-architecture");
assert.equal(architecture.runtime.cloudflare.worker, "blueski-api");
assert.equal(architecture.runtime.cloudflare.d1Database, "blueski-core");
assert.equal(architecture.runtime.mediaStorage.binaryProvider, "blogger");
assert.equal(architecture.runtime.mediaStorage.metadataProvider, "cloudflare-d1");
assert.equal(architecture.runtime.mediaStorage.d1StoresBinary, false);
assert.equal(architecture.runtime.mediaStorage.workerRelaysMediaBytes, false);
assert.equal(architecture.runtime.mediaStorage.privateMediaAllowed, false);
assert.equal(apiGovernance.authority.repository, "Trendyzima/testagram-api");
assert.equal(apiGovernance.authority.role, "central-api-contract-and-integration-control-plane");
assert.equal(apiGovernance.authority.does_not_host_runtime, true);
assert.equal(apiGovernance.runtime.repository, "Trendyzima/blogger-and-GitHub-");
assert.equal(apiGovernance.runtime.origin, "https://api.blueski.top");
assert.equal(apiGovernance.repositories.length, 10, "API governance must register all ten integrated repositories.");
const routeOperationKeys = routes.routes.map((route) => route.method + " " + route.path);
assert.equal(new Set(routeOperationKeys).size, routeOperationKeys.length, "The route inventory must contain exactly one maturity record per HTTP method and path.");
const publicOperationKeys = [];
const openapiLines = openapi.split(/\r?\n/);
for (let index = 0; index < openapiLines.length; index += 1) {
  const pathMatch = openapiLines[index].match(/^  (\/[^:]+):$/);
  if (!pathMatch) continue;
  let end = index + 1;
  while (end < openapiLines.length && !/^  \//.test(openapiLines[end])) end += 1;
  for (const line of openapiLines.slice(index + 1, end)) {
    const methodMatch = line.match(/^    (get|post|put|patch|delete|options|head|trace):$/);
    if (methodMatch) publicOperationKeys.push(methodMatch[1].toUpperCase() + " " + pathMatch[1]);
  }
}
const contractedOperationKeys = routes.routes.filter((route) => route.status === "contracted").map((route) => route.method + " " + route.path).sort();
const candidateRoutes = routes.candidateRoutes?.routes ?? [];
const candidateOperationKeys = candidateRoutes.filter((route) => route.status === "candidate").map((route) => route.method + " " + route.path).sort();
const candidateOperationSet = new Set(candidateOperationKeys);
const publishedCandidateOperations = publicOperationKeys.filter((operation) => candidateOperationSet.has(operation)).sort();
const releasedPublicOperations = publicOperationKeys.filter((operation) => !candidateOperationSet.has(operation)).sort();
assert.deepEqual(contractedOperationKeys, releasedPublicOperations, "Released public OpenAPI operations and contracted route inventory must match exactly by HTTP method and path.");
assert.deepEqual(candidateOperationKeys, publishedCandidateOperations, "Candidate OpenAPI operations must match the separately pinned candidate route inventory exactly.");
if (candidateRoutes.length) {
  assert.ok(Number.isInteger(routes.candidateRoutes.pullRequest), "Candidate routes must pin an unmerged source pull request.");
  assert.ok(routes.candidateRoutes.sourceRef && routes.candidateRoutes.sourceRef !== routes.sourceRef, "Candidate routes must be pinned to a distinct source commit.");
  assert.ok(candidateRoutes.every((route) => route.status === "candidate" && route.reason && route.reason.length >= 20), "Candidate routes require explicit candidate maturity and release-boundary reasons.");
}
assert.ok(apiGovernance.repositories.some((item) => item.id === "federated-content" && item.fullName === "Trendyzima/federated-content" && item.role === "federated-content-processing-reference"), "Federated Content must be the tenth authoritative repository.");
assert.equal(apiGovernance.repositories.find((item) => item.id === "video-worker").role, "bounded-video-staging-signed-route-one-Blogger-relay-and-allowlisted-d1-command-journal");
assert.equal(apiGovernance.repositories.find((item) => item.id === "flutter").role, "native-client-with-direct-route-two-Blogger-publisher");
assert.ok(architecture.repositories.find((item) => item.id === "video-worker").role.includes("signed Route 1 hybrid Blogger publishing relay"));
assert.ok(architecture.repositories.find((item) => item.id === "flutter").role.includes("direct Route 2"));
assert.ok(apiGovernance.non_negotiable_invariants.includes("Exactly ten authoritative repositories belong to the Testagram platform, including federated-content; Testagram-data-centre- is auxiliary conformance support outside the ten."), "API governance must not exclude the tenth integrated repository.");
assert.equal(apiGovernance.api_surfaces.activitypub_protocol.contract_file, "contracts/protocols/activitypub-main-worker-v1.yaml");
assert.equal(apiGovernance.api_surfaces.activitypub_protocol.runtime_owner, "Trendyzima/blogger-and-GitHub-");
assert.equal(apiGovernance.repositories.length, 10);
assert.ok(apiGovernance.repositories.some((item) => item.id === "federated-content" && item.fullName === "Trendyzima/federated-content"));
assert.ok(apiGovernance.non_negotiable_invariants.includes("testagram-api is the central authority for API contracts, not a competing API server."));
assert.equal(architecture.runtime.repository, "Trendyzima/blogger-and-GitHub-");
assert.equal(architecture.runtime.vps_required, false);
assert.equal(architecture.runtime.vps_required_for_route_one, true);
assert.equal(architecture.runtime.vps_required_for_route_two, false);
assert.equal(architecture.runtime.bloggerPublishingRoutes.routeOne.requiresVps, true);
assert.equal(architecture.runtime.bloggerPublishingRoutes.routeTwo.requiresVps, false);
assert.equal(architecture.runtime.bloggerPublishingRoutes.routeTwo.requiresMainForAdmissionAndCanonicalReconciliation, true);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.enabled, false);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.source_implemented, true);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.max_state_files, 10000);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.terminal_record_retention_seconds, 2592000);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.writes_d1, false);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.authenticates_members, false);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.chooses_blog, false);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.persistent_state_contains.includes("payload_hash"), true);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.never_persists.includes("Blogger access token"), true);
assert.equal(architecture.runtime.instabox_blogger_publish_relay.never_persists.includes("post body"), true);
assert.equal(linkedBloggerIdentitySchema.properties.googleClientId.type.includes("null"), true);
assert.match(JSON.stringify(linkedBloggerIdentitySchema.properties.googleClientId), /client secret/i);
assert.ok(architecture.runtime.cloudflare.targetRole.startsWith("Primary product runtime, identity and durable data authority"));
assert.ok(architecture.runtime.bloggerPublishingRoutes.routeOne.flow.includes("Main Worker and Cloudflare D1"));
assert.ok(architecture.runtime.bloggerPublishingRoutes.routeTwo.flow.includes("Google identity and Blogger OAuth"));
assert.equal(apiGovernance.api_surfaces.vps_blogger_publishing.access_token_persisted, false);
assert.equal(apiGovernance.api_surfaces.vps_blogger_publishing.post_body_persisted, false);
assert.equal(apiGovernance.api_surfaces.vps_blogger_publishing.writes_d1, false);
assert.ok(apiGovernance.api_surfaces.vps_blogger_publishing.shared_idempotency.includes("blueskiPublishKey"));
assert.ok(apiGovernance.non_negotiable_invariants.some((item) => item.includes("signed Route 1 hybrid Blogger publishing relay")));
assert.ok(apiGovernance.non_negotiable_invariants.some((item) => item.includes("No general-purpose always-on VPS backend")));
assert.ok(apiGovernance.non_negotiable_invariants.some((item) => item.includes("Route 2 may bypass the VPS but still requires Main admission")));
assert.ok(linkedBloggerIdentitySchema.required.includes("googleClientId"));
assert.equal(apiGovernance.api_surfaces.vps_blogger_publishing.contract_file, "contracts/internal/openapi/vps-blogger-publish-v1.yaml");
assert.equal(apiGovernance.api_surfaces.owner_linked_blogger_identity.endpoint, "GET /api/me");
assert.equal(architecture.runtime.instabox_video_worker.enabled, true);
assert.equal(architecture.runtime.instabox_video_worker.downloads_video_bytes, false);
assert.equal(videoIngestJobSchema.additionalProperties, false);
assert.equal(videoIngestJobSchema.properties.blog_id.pattern, "^[0-9]+$");
assert.equal(videoIngestManifestSchema.properties.candidates.maxItems, 20);
assert.equal(videoIngestManifestSchema.properties.candidates.items.properties.has_video.const, true);
assert.equal(videoIngestManifestSchema.properties.candidates.items.properties.content_hash.pattern, "^[A-Fa-f0-9]{64}$");
assert.equal(apiGovernance.api_surfaces.vps_video_ingestion.contract_file, "contracts/internal/openapi/vps-video-ingest-v1.yaml");
assert.ok(videoIngestOpenApi.includes("  /v1/jobs:"));
assert.ok(videoIngestOpenApi.includes("  /v1/jobs/{job_id}:"));
for (const header of ["CF-Access-Client-Id", "CF-Access-Client-Secret", "X-Testagram-Timestamp", "X-Testagram-Nonce"]) {
  assert.ok(videoIngestOpenApi.includes(header), "VPS ingestion contract missing authentication header: " + header);
}
assert.ok(videoIngestOpenApi.includes("X-Testagram-Signature") && videoIngestOpenApi.includes("HMAC-SHA256"), "VPS ingestion must require its scoped HMAC signature");
assert.equal(sources.repositories["video-worker"].d1Journal.hmacSha256Required, true, "D1 journal must require its separately scoped HMAC key");
assert.ok(!videoIngestOpenApi.includes("/api/internal/video-discovery/"), "Retired alternate Main-ingress video discovery routes must not be contracted");
assert.ok(sources.repositories.main.sourcePaths.includes("worker/video-ingest-vps.ts"));
assert.ok(sources.repositories.main.sourcePaths.includes("worker/migrations/20261229_story_archive.sql"));
assert.ok(sources.repositories.main.sourcePaths.includes("worker/d1-journal.ts"));
assert.ok(sources.repositories.main.sourcePaths.includes("worker/migrations/20261227_d1_like_journal.sql"));
assert.ok(sources.repositories.main.sourcePaths.includes("tool/test_d1_like_journal.mjs"));
assert.ok(sources.repositories.main.sourcePaths.includes("tool/test_vps_video_ingestion.mjs"));
assert.ok(sources.repositories["video-worker"].sourcePaths.includes("cmd/video-feed-ingest/main.go"));
assert.ok(sources.repositories["video-worker"].sourcePaths.includes("cmd/video-feed-ingest/main_test.go"));
assert.equal(sources.repositories["video-worker"].fullName, "Trendyzima/Testagram-backend-");
assert.equal(sources.repositories["video-worker"].ref.length, 40);
assert.match(architecture.runtime.public_media_binary_authority, /Blogger/);
assert.match(architecture.runtime.blogger_ownership, /Each member publishes through their own connected Blogger blog/);
assert.equal(architecture.runtime.native_video_playback.youtube_required, false);
assert.equal(architecture.runtime.native_video_playback.youtube_fallback, false);
assert.equal(architecture.repositories.length, 10);
assert.ok(architecture.repositories.some((item) => item.full_name === "Trendyzima/testagram-flutter-client-"));
assert.ok(architecture.repositories.some((item) => item.full_name === "Trendyzima/actions-rank"));
assert.ok(architecture.repositories.some((item) => item.full_name === "Trendyzima/testagram-api"));
assert.ok(architecture.repositories.some((item) => item.full_name === "Trendyzima/the-algorithm"));
assert.ok(architecture.repositories.some((item) => item.full_name === "Trendyzima/communitynotes"));
assert.deepEqual(architecture.excludedRepositories, []);
assert.ok(architecture.repositories.some((item) => item.id === "federated-content" && item.full_name === "Trendyzima/federated-content"));
assert.ok(architecture.supportingIntegrationRepositories.some((item) => item.full_name === "Trendyzima/Testagram-data-centre-" && item.runtime_boundary.includes("not counted in the ten")));
assert.ok(!/^  \/api\/video\//m.test(openapi), "retired creator/HLS video routes must not be published");
assert.ok(openapi.includes("https://api.blueski.top"), "OpenAPI must use the authoritative Main Worker custom domain");
assert.ok(!openapi.includes("https://api.flixnet.testagram.site"), "retired API hostname must not be published");
assert.ok(!openapi.includes("https://api.testagram.site"), "obsolete API hostname must not be published");
assert.ok(dartClient.includes("https://api.blueski.top") === false, "SDK origins must be supplied by the consuming app, not hardcoded");
assert.ok(dartClient.includes("'/api/posts'") && dartClient.includes("'/api/public/posts'"));
assert.ok(tsClient.includes('publishBloggerPost') && tsClient.includes('"/api/posts"'));
assert.doesNotMatch(dartClient + tsClient, /\/api\/social\/posts|\/api\/feed\/home/,
  "Shared SDKs must not expose retired Backend routes.");
for (const path of [
  "/api/auth/capabilities",
  "/api/auth/signup",
  "/api/auth/login",
  "/api/auth/verify-email",
  "/api/auth/resend-verification",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
]) {
  assert.ok(openapi.includes("  " + path + ":"), "Main email/password route must be contracted: " + path);
  assert.ok(routes.routes.some((item) => item.path === path && item.status === "contracted"),
    "Main email/password route must be contracted in the source-audited inventory: " + path);
}
assert.ok(openapi.includes("Google OIDC"), "Google OIDC must remain an available Main authentication method.");
assert.ok(openapi.includes("Google OIDC"), "Main Google OIDC mobile authentication must be documented");
assert.equal(routes.sourceRef, sources.repositories.main.ref, "route inventory must pin the same accepted Main source as the source lock");
if (sources.repositories.main.candidateRef) {
  assert.equal(routes.candidateSourceRef, sources.repositories.main.candidateRef, "candidate route inventory must pin the immutable Main pull-request source");
  assert.ok(sources.repositories.main.candidateSourcePaths.includes("worker/email-auth.ts"));
  assert.ok(sources.repositories.main.candidateSourcePaths.includes("worker/migrations/20261220_email_password_auth.sql"));
} else {
  assert.equal(routes.candidateSourceRef, null, "no unmerged Main candidate may be recorded when none is active");
  assert.deepEqual(sources.repositories.main.candidateSourcePaths, [], "candidate source paths must be empty when no candidate is active");
}
assert.ok(routes.routes.some((item) => item.method === "POST" && item.path === "/api/mobile/auth/exchange" && item.status === "contracted"));
assert.ok(routes.routes.some((item) => item.method === "POST" && item.path === "/api/media/upload-session" && item.status === "contracted"));
assert.ok(!routes.routes.some((item) => item.path.startsWith("/internal/cdn/") || item.path.startsWith("/v1/feed/")),
  "legacy CDN and feed service routes must not appear in the current route inventory");
assert.ok(!routes.routes.some((item) => item.path.startsWith("/api/video/")), "retired video routes must not remain active");
assert.ok(routes.routes.some((item) => item.method === "GET" && item.path === "/api/public/videos" && item.status === "contracted"));
const nativeProfileRoutes = [
  ["GET", "/api/posts"],
  ["GET", "/api/post-interactions"],
  ["GET", "/api/members"],
  ["GET", "/api/profile/links"],
  ["POST", "/api/profile/links"],
  ["GET", "/api/members/posts"],
  ["GET", "/api/members/activity"],
  ["GET", "/api/follows"],
  ["POST", "/api/follows"],
  ["DELETE", "/api/follows"],
  ["GET", "/api/follow-requests"],
  ["POST", "/api/follow-requests"],
  ["POST", "/api/blocks"],
  ["DELETE", "/api/blocks"],
  ["GET", "/api/followers"],
  ["GET", "/api/following"],
];
for (const [method, path] of nativeProfileRoutes) {
  assert.ok(routes.routes.some((item) => item.method === method && item.path === path && item.status === "contracted"),
    method + " " + path + " must be source-audited and contracted");
  assert.ok(openapi.includes("  " + path + ":"), method + " " + path + " must appear in OpenAPI");
}
for (const operation of [
  "getCanonicalPost", "getCanonicalPostInteractions", "getMemberProfile", "getMemberProfileLinks", "updateMemberProfileLinks",
  "getMemberProfilePosts", "getMemberActivity", "getMemberConnections",
  "followMember", "unfollowMember", "blockMember", "unblockMember",
  "decideFollowRequest", "listStoryArchive", "archiveStory", "unarchiveStory",
]) {
  assert.ok(dartClient.includes(operation), "Dart SDK missing native profile operation: " + operation);
  assert.ok(tsClient.includes(operation), "TypeScript SDK missing native profile operation: " + operation);
}
assert.ok(dartClient.includes("getFollowRequests"), "Dart SDK missing follow request listing");
assert.ok(tsClient.includes("listFollowRequests"), "TypeScript SDK missing follow request listing");
const expectedPeerPins = {
  "federated-content": ["Trendyzima/federated-content", "99a7d91c7b0c2b7c302d59d35a5ffe8ed564ea9d"],
  "main": ["Trendyzima/blogger-and-GitHub-", "afc7865acf18dfd14069c313fe37f7bf0c083186"],
  "flutter-client": ["Trendyzima/testagram-flutter-client-", "8f1210f6a626eb8954ce97fc3b79411ee8745393"],
  "actions-rank": ["Trendyzima/actions-rank", "dcbdfc1a526e456457b215df91faadcee169afe5"],
  "federation": ["Trendyzima/federation", "220a5b621b5fc7378c829bf98a2a3405fd468bf0"],
  "cdn": ["Trendyzima/cdn-", "8567a0baf1b19813d38c83fe1bd18708c9ec6295"],
  "algorithm": ["Trendyzima/the-algorithm", "0def3c93079285eb1e2771fffe3f2022540f80a0"],
  "community-notes": ["Trendyzima/communitynotes", "099a5a58ead7e20b9e87a99f58983372683535fc"],
  "video-worker": ["Trendyzima/Testagram-backend-", "b816738029d842837160de862bec9a0cd96117d4"]
};
assert.deepEqual(Object.keys(sources.repositories).sort(), Object.keys(expectedPeerPins).sort(),
  "Nine peer repositories are pinned, including federated-content as the tenth authoritative platform organ.");
assert.equal(sources.repositories["federated-content"].runtimeAllowed, false);
assert.equal(sources.repositories["federated-content"].productionDependencyAllowed, false);
assert.equal(sources.repositories["federated-content"].localIdentityAuthority, false);
for (const [id, [fullName, ref]] of Object.entries(expectedPeerPins)) {
  assert.equal(sources.repositories[id].fullName, fullName, id + " repository identity drifted");
  assert.equal(sources.repositories[id].ref, ref, id + " must pin the accepted immutable mainline SHA");
  assert.match(ref, /^[a-f0-9]{40}$/, id + " source pin must be an immutable SHA");
  assert.ok(sources.repositories[id].sourcePaths.length > 0, id + " must declare contract-critical source paths");
}
assert.equal(sources.repositories["actions-rank"].candidateRef, "6101fa3ed67bd4b946f05a78f24f6df26e4063d5", "Actions Rank v128 candidate must be immutable and distinct from integrated mainline");
assert.deepEqual(sources.repositories["actions-rank"].candidateSourcePaths, [".github/workflows/integration-contract.yml","INTEGRATION_CONTRACT.md","README.md","integration-contract.json","tests/test_mesh_ledger.py","tool/test_actions_rank_orchestration.py","tool/verify_integration_contract.py"]);
assert.equal(sources.repositories["actions-rank"].mainIntegratedRef, "dcbdfc1a526e456457b215df91faadcee169afe5",
  "Main's Actions Rank integration must match the current v123 integrated mainline ref");
assert.equal(sources.repositories.federation.mainIntegratedRef, "2029e9f90b5f6f3f39cececf1650f2f8622a1786",
  "Main's Federation integration must remain on the reviewed protocol package pin until deliberately upgraded");
const videoWorker = sources.repositories["video-worker"];
const mainSource = sources.repositories.main;
const flutterSource = sources.repositories["flutter-client"];
const dataCentreSupport = sources.auxiliaryRepositories[0];
assert.equal(dataCentreSupport.fullName, "Trendyzima/Testagram-data-centre-");
assert.equal(dataCentreSupport.ref, "74d19fe6ee28593bfca5b00ea6e0a78058f16912");
assert.equal(dataCentreSupport.countsAsMeshNode, false);
assert.equal(dataCentreSupport.runtimeAllowed, false);
assert.equal(dataCentreSupport.productionDependencyAllowed, false);
assert.ok(dataCentreSupport.sourcePaths.includes("docs/DATA_CENTRE_INTEGRATION.md"));
assert.ok(!dataCentreSupport.sourcePaths.includes(".github/workflows/fusion-mesh-adapter.yml"));
assert.ok(sources.policy.includes("three separately bounded supporting components"));
assert.ok(sources.policy.includes("Route 1"));
assert.ok(sources.policy.includes("Route 2"));
assert.equal(mainSource.ref, expectedPeerPins.main[1]);
assert.ok(mainSource.sourcePaths.includes("src/blogger-direct.ts"));
assert.ok(mainSource.sourcePaths.includes("worker/video-classification.ts"));
assert.ok(mainSource.sourcePaths.includes("src/blogger-media-picker.css"));
assert.ok(mainSource.sourcePaths.includes("src/polls.tsx"));
assert.ok(mainSource.sourcePaths.includes("src/explore-studio.tsx"));
assert.ok(mainSource.sourcePaths.includes("src/style.css"));
assert.ok(mainSource.sourcePaths.includes("src/ProfileAvatarUpload.tsx"));
assert.ok(mainSource.sourcePaths.includes("src/unified-discovery-mosaic.css"));
assert.ok(mainSource.sourcePaths.includes("src/marketplace.tsx"));
assert.ok(mainSource.sourcePaths.includes("src/home-discovery.tsx"));
assert.ok(mainSource.sourcePaths.includes("src/page-experience.tsx"));
assert.ok(mainSource.sourcePaths.includes("worker/migrations/20261211_shared_public_ingestion_topics.sql"));
assert.ok(mainSource.sourcePaths.includes("src/trending-discovery.tsx"));
assert.ok(mainSource.sourcePaths.includes("worker/migrations/20261211_indexed_public_video_classification.sql"));
assert.ok(mainSource.sourcePaths.includes("src/live-content-mosaic.css"));
assert.ok(mainSource.sourcePaths.includes("src/page-experience.css"));
assert.ok(mainSource.sourcePaths.includes("package-lock.json"));
assert.ok(mainSource.sourcePaths.includes("src/hashtag-discovery.tsx"));
assert.ok(mainSource.sourcePaths.includes("worker/migrations/20261221_blogger_only_video_reclassification.sql"));
assert.ok(mainSource.sourcePaths.includes(".github/workflows/deploy.yml"));
assert.ok(mainSource.sourcePaths.includes("src/video-experience.css"));
assert.ok(sources.repositories.cdn.sourcePaths.includes("cloudflare/wrangler.toml"));
assert.ok(mainSource.sourcePaths.includes("tool/test_blogger_dual_route_contract.mjs"));
assert.equal(flutterSource.ref, expectedPeerPins["flutter-client"][1]);
assert.ok(flutterSource.sourcePaths.includes("lib/core/direct_blogger_publisher.dart"));
assert.ok(flutterSource.sourcePaths.includes("test/core/direct_blogger_publisher_test.dart"));
assert.equal(sources.repositories["federated-content"].ref, "99a7d91c7b0c2b7c302d59d35a5ffe8ed564ea9d");
assert.ok(sources.repositories["federated-content"].sourcePaths.includes("go.mod"));
assert.ok(sources.repositories["federated-content"].sourcePaths.includes("internal/store/store.go"));
assert.ok(sources.repositories["federated-content"].sourcePaths.includes(".github/workflows/fusion-mesh-adapter.yml"));
assert.equal(videoWorker.integrationMode, "bounded-temporary-video-feed-staging-plus-signed-blogger-publish-relay-plus-allowlisted-d1-command-journal");
assert.equal(videoWorker.maxScratchTtlSeconds, 14400);
assert.equal(videoWorker.deleteAfterMainAck, true);
assert.equal(videoWorker.defaultSpoolMaxBytes, 10485760);
assert.equal(videoWorker.defaultSpoolMaxFiles, 100);
assert.equal(videoWorker.mediaBytesDownloaded, false);
assert.equal(videoWorker.persistentStateAllowed, false);
assert.ok(videoWorker.integrationMode.includes("signed-blogger-publish-relay"));
assert.ok(videoWorker.sourcePaths.includes("cmd/video-feed-ingest/blogger_publish.go"));
assert.ok(videoWorker.sourcePaths.includes("cmd/video-feed-ingest/blogger_publish_test.go"));
assert.ok(videoWorker.sourcePaths.includes(".env.example"));
assert.ok(videoWorker.bloggerPublishRelay.neverPersists.includes("Blogger access token"));
assert.ok(videoWorker.bloggerPublishRelay.neverPersists.includes("post body"));
assert.equal(videoWorker.bloggerPublishRelay.enabledByDefault, false);
assert.equal(videoWorker.publicApiAllowed, false);
assert.ok(videoWorker.sourcePaths.includes("cmd/video-feed-ingest/main.go"));
assert.ok(videoWorker.sourcePaths.includes("cmd/video-feed-ingest/main_test.go"));
assert.ok(videoWorker.sourcePaths.includes("cmd/d1-journal/main.go"));
assert.ok(videoWorker.sourcePaths.includes("cmd/d1-journal/main_test.go"));
assert.deepEqual(videoWorker.d1Journal.allowedOperations, ["reaction.set.v1", "blogger.blogs.reconcile.v1", "blogger.blog.sync.v1"]);
assert.equal(videoWorker.d1Journal.enabledByDefault, false);
assert.equal(videoWorker.d1Journal.runtimeEnabled, false);
assert.equal(videoWorker.d1Journal.commandTtlSeconds, 86400);
assert.equal(videoWorker.d1Journal.maxStateBytes, 16777216);
assert.equal(videoWorker.d1Journal.maxCommands, 1000);
assert.equal(videoWorker.d1Journal.maxRequestBytes, 65536);
assert.equal(videoWorker.d1Journal.leaseSeconds, 120);
assert.equal(videoWorker.d1Journal.maxNonces, 2000);
assert.equal(videoWorker.d1Journal.nonceRetentionSeconds, 600);
assert.equal(videoWorker.d1Journal.timestampSkewSeconds, 300);
assert.equal(videoWorker.d1Journal.hmacSha256Required, true);
assert.equal(videoWorker.d1Journal.cloudflareAccessServiceTokenRequired, true);
assert.equal(videoWorker.d1Journal.listener, "loopback-default; explicit private internal Docker network only; no host port; continuity gateway only");
assert.equal(videoWorker.d1Journal.privateIngressConfigured, false);
assert.equal(videoWorker.d1Journal.executesSql, false);
assert.equal(videoWorker.d1Journal.publicApiAllowed, false);
assert.equal(architecture.runtime.instabox_d1_journal.enabled, false);
assert.deepEqual(architecture.runtime.instabox_d1_journal.operationAllowlist, ["reaction.set.v1", "blogger.blogs.reconcile.v1", "blogger.blog.sync.v1"]);
assert.ok(apiGovernance.api_surfaces.d1_command_journal.contract_file.endsWith("d1-journal-v1.yaml"));
assert.match(apiGovernance.api_surfaces.d1_command_journal.status, /D1_JOURNAL_ENABLED remains false/);
assert.match(apiGovernance.api_surfaces.optional_federation_relay.status, /outside the approved VPS runtime boundary/);
assert.ok(!videoWorker.sourcePaths.some((path) => path.startsWith("video-ingestion/")),
  "retired Python video-worker paths must not remain in the source lock");
assert.equal(architecture.runtime.mobile_auth.authority, "Main Worker and Cloudflare D1");
assert.equal(sources.repositories.algorithm.license, "AGPL-3.0");
assert.equal(sources.repositories.algorithm.runtimeAllowed, false);
assert.equal(sources.repositories["community-notes"].license, "Apache-2.0");
assert.equal(sources.repositories["community-notes"].runtimeAllowed, false);
assert.equal(architecture.runtime.email_password_auth.authority, "Main Worker and Cloudflare D1");
assert.equal(architecture.runtime.email_password_auth.enabled_by_default, false);
assert.equal(architecture.runtime.email_password_auth.consent, "18+ age confirmation and versioned Terms/Privacy acceptance");
assert.equal(architecture.runtime.mobile_auth.callback, "testagram://oauth/callback");
for (const route of [
  "/auth/google/mobile/start:",
  "/api/mobile/auth/exchange:",
  "/api/mobile/auth/refresh:",
  "/api/mobile/auth/logout:",
  "/api/mobile/auth/session:",
  "/api/mobile/blogger/authorization/start:",
]) assert.ok(openapi.includes(route), "Main mobile OAuth route is missing from OpenAPI: " + route);
assert.ok(openapi.includes("testagramMobileBearer:"), "Opaque mobile bearer scheme is missing from OpenAPI.");
assert.ok(openapi.includes("MainMobileSessionTokens:"), "Mobile token response schema is missing from OpenAPI.");

const openApiPaths = openapi.split("\n").filter((line) => line.startsWith("  /") && line.endsWith(":")).map((line) => line.slice(2, -1));
const contractedRoutes = routes.routes.filter((item) => item.status === "contracted");
const registeredOnlyRoutes = routes.routes.filter((item) => item.status === "registered-only");
for (const path of openApiPaths.filter((path) => !candidateRoutes.some((route) => route.path === path))) {
  assert.ok(contractedRoutes.some((route) => route.path === path),
    `Released OpenAPI path is not marked contracted in the source-audited route inventory: ${path}`);
}
const releasedOpenApiPaths = openApiPaths.filter((path) => !candidateRoutes.some((route) => route.path === path));
assert.equal(new Set(contractedRoutes.map((route) => route.path)).size, releasedOpenApiPaths.length,
  "Every released OpenAPI path must be backed by at least one contracted route inventory operation.");
for (const path of [
  "/api/profiles/link",
  "/api/media/upload-status",
  "/api/media",
  "/api/public/topics",
  "/api/members/suggested",
  "/api/notifications",
  "/api/notifications/read",
  "/api/mobile/blogger/authorization/start",
  "/api/feed/engagement",
  "/api/reactions",
  "/api/reposts",
  "/api/comments",
]) {
  assert.ok(contractedRoutes.some((route) => route.path === path), "Flutter Main operation is not centrally contracted: " + path);
  assert.ok(dartClient.includes("'" + path + "'"), "Dart SDK is missing " + path);
  assert.ok(tsClient.includes('"' + path + '"'), "TypeScript SDK is missing " + path);
}
const endpointBlock = tsClient.slice(tsClient.indexOf("export const endpoints = {"));
for (const match of endpointBlock.matchAll(/:\s*"([^"]+)"/g)) {
  assert.ok(contractedRoutes.some((route) => route.path === match[1]), "TypeScript SDK exposes an uncontracted route: " + match[1]);
}
assert.ok(openApiPaths.length > 0, "central OpenAPI catalogue must not be empty");
for (const route of contractedRoutes) {
  const marker = `  ${route.path}:`;
  const start = openapi.indexOf(marker);
  assert.notEqual(start, -1, `Contracted route missing from central OpenAPI: ${route.method} ${route.path}`);
  const next = openapi.indexOf("\n  /", start + marker.length);
  const block = openapi.slice(start, next < 0 ? openapi.length : next);
  assert.ok(block.includes(`
    ${route.method.toLowerCase()}:`),
    `Contracted HTTP method missing from OpenAPI: ${route.method} ${route.path}`);
}

assert.ok(registeredOnlyRoutes.length > 0,
  "Unreviewed handlers must remain visible as registered-only rather than silently becoming client APIs.");
assert.ok(!openapi.includes("/api/social/posts"), "Legacy Backend API paths must not leak into the Main Worker contract.");
assert.ok(!openapi.includes("/api/feed/home"), "Legacy Backend feed paths must not leak into the Main Worker contract.");

console.log("Ten-repository API governance passed: Main remains the only product runtime; Route 1 uses the bounded signed VPS Blogger relay; Route 2 bypasses the VPS but retains Main admission and canonical receipts.");
