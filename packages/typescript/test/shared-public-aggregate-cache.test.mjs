import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const cache = JSON.parse(readFileSync("contracts/cache/shared-public-aggregate-cache-v1.json", "utf8"));
const fusion = JSON.parse(readFileSync("contracts/registry/repository-fusion-mesh-v1.json", "utf8"));

test("shared aggregate cache contract is public-only and privacy-safe", () => {
  assert.equal(cache.schema_version, 1);
  assert.equal(cache.contract_id, "blueski.shared-public-aggregate-cache.v1");
  assert.equal(cache.cache_scope, "public-aggregate-feed-engagement-only");
  assert.equal(cache.status, "implemented-in-main-source; 15k-user-and-shared-edge-measurement-pending");
  assert.equal(cache.implementation.worker_cache_hit_executes_worker, true);
  assert.equal(cache.implementation.worker_invocation_bypass, false);
  assert.equal(cache.implementation.measured_15000_distinct_users, false);
  assert.equal(cache.key.algorithm, "SHA-256");
  assert.ok(cache.key.forbidden_inputs.includes("cookie"));
  assert.ok(cache.key.forbidden_inputs.includes("account ID"));
  assert.ok(cache.shared_payload.forbidden.includes("private posts"));
  assert.ok(cache.shared_payload.forbidden.includes("viewer liked state"));
  assert.equal(cache.viewer_overlay.must_not_be_cached, true);
});

test("aggregate cache TTL and Worker invocation accounting are explicit", () => {
  assert.equal(cache.freshness.fresh_ttl_seconds, 10);
  assert.equal(cache.freshness.stale_fallback_seconds, 60);
  assert.equal(cache.bypass_accounting.worker_cache_hit_counts_as_worker_request, true);
  assert.ok(cache.bypass_accounting.does_not_reduce.includes("Main Worker invocation count"));
  assert.equal(cache.invalidation.aggregate_ttl_replaces_per_mutation_version_row_writes, true);
});

test("Fusion registry pins cache contracts without creating a new runtime or live event bus", () => {
  assert.equal(fusion.cache_contracts.shared_public_aggregate_cache.schema, "contracts/cache/shared-public-aggregate-cache-v1.json");
  assert.equal(fusion.cache_contracts.shared_public_aggregate_cache.runtime_owner, "Trendyzima/blogger-and-GitHub-");
  assert.equal(fusion.cache_contracts.public_feed_workers_cache.schema, "contracts/cache/public-feed-workers-cache-v1.json");
  assert.equal(fusion.cache_contracts.public_feed_workers_cache.runtime_owner, "Trendyzima/blogger-and-GitHub-");
  assert.match(fusion.status, /runtime-event-transport-not-implemented/);
});

test("public unified-feed cache is generation-keyed and private-safe", () => {
  const feed = JSON.parse(readFileSync("contracts/cache/public-feed-workers-cache-v1.json", "utf8"));
  assert.equal(feed.endpoint, "GET /api/public/posts");
  assert.equal(feed.cache.product, "Cloudflare Workers Cache API");
  assert.equal(feed.cache.key.generation_table, "blogger_public_feed_revision");
  assert.equal(feed.cache.key.generation_read_before_lookup, true);
  assert.deepEqual(feed.cache.key.dimensions, ["generation", "maxResults", "startIndex", "youtubePublicFeedEnabled"]);
  assert.equal(feed.cache.ttl_seconds, 60);
  assert.equal(feed.cache.external_response_cache_control, "no-store");
  assert.ok(feed.cache.key.forbidden_inputs.includes("cookie"));
  assert.ok(feed.cache.key.forbidden_inputs.includes("OAuth credential"));
  assert.ok(feed.privacy.excluded.includes("private posts"));
  assert.equal(feed.privacy.generation_read_failure, "fail closed; do not use an unvalidated cache entry or VPS snapshot");
});

test("Worker Cache API hits are never misreported as shared-edge hits", () => {
  const feed = JSON.parse(readFileSync("contracts/cache/public-feed-workers-cache-v1.json", "utf8"));
  assert.equal(feed.quota_accounting.cache_hit_executes_worker, true);
  assert.equal(feed.quota_accounting.cache_hit_counts_as_worker_request, true);
  assert.equal(feed.quota_accounting.generation_rows_read_per_request, 1);
  assert.equal(feed.quota_accounting.worker_cache_hit_counts_as_shared_edge_hit, false);
  assert.ok(feed.quota_accounting.cache_hit_does_not_reduce.includes("HTTP Worker request allowance"));
});
