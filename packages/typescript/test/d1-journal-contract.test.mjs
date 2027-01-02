import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const journal = readFileSync("contracts/internal/openapi/d1-journal-v1.yaml", "utf8");
const publicApi = readFileSync("contracts/openapi/testagram-v1.yaml", "utf8");
const video = readFileSync("contracts/internal/openapi/vps-video-ingest-v1.yaml", "utf8");
const lock = JSON.parse(readFileSync("contracts/sources.lock.json", "utf8"));
const architecture = JSON.parse(readFileSync("contracts/registry/ten-repository-architecture.json", "utf8"));
const governance = JSON.parse(readFileSync("contracts/registry/api-governance.json", "utf8"));

test("D1 journal is a private, bounded, allowlisted continuity protocol", () => {
  assert.match(journal, /version: 1\\.1\\.2/);
  assert.match(journal, /pending or leased commands/);
  for (const path of [
    "/v1/journal/commands:",
    "/v1/journal/lease:",
    "/v1/journal/ack:",
  ]) assert.ok(journal.includes(path), "D1 journal contract missing " + path);

  for (const header of [
    "CF-Access-Client-Id",
    "CF-Access-Client-Secret",
  ]) assert.ok(journal.includes(header), "D1 journal authentication is missing " + header);

  assert.match(journal, /const: reaction\.set\.v1/);
  assert.match(journal, /const: blogger\.blogs\.reconcile\.v1/);
  assert.match(journal, /const: blogger\.blog\.sync\.v1/);
  for (const path of ["/v1/continuity/public-snapshots/put:", "/v1/continuity/public-snapshots/get:", "/v1/continuity/quota-signal:"]) assert.ok(journal.includes(path), "continuity route missing " + path);
  assert.match(journal, /D1JournalBloggerBlogSyncCommand/);
  assert.match(journal, /D1JournalBloggerBlogsReconcileCommand/);
  assert.match(journal, /D1PublicSnapshotPutRequest/);
  assert.match(journal, /D1QuotaSignalRequest/);
  assert.ok(journal.includes("/v1/continuity/status:"), "resource-scoped lifecycle status must be contracted");
  assert.ok(journal.includes("/v1/continuity/recovery:"), "verified D1 failback must be contracted");
  assert.match(journal, /pending_commands/);
  assert.match(journal, /leased_commands/);
  assert.match(journal, /healthy_probes/);
  assert.match(journal, /reconciliation_complete/);
  assert.match(journal, /encrypted_refresh_token/);
  assert.match(journal, /maximum 24-hour command lifetime/);
  assert.match(journal, /64 KiB request bodies/);
  assert.match(journal, /16 MiB total state/);
  assert.match(journal, /1,000 retained/);
  assert.match(journal, /two-minute leases/);
  assert.match(journal, /2,000 retained nonces/);
  assert.match(journal, /ten-minute nonce lifetime/);
  assert.match(journal, /five-minute timestamp skew/);
  assert.match(journal, /never executes SQL/);
  assert.match(journal, /dedicated Cloudflare Access\s+service-token credentials, a timestamp, a one-use nonce and an HMAC-SHA256/);
  assert.match(journal, /HMAC-SHA256/);
  assert.match(journal, /X-Testagram-Signature/);
  assert.match(journal, /exact request body/);
  assert.match(journal, /TestagramSignature/);
  assert.equal((journal.match(/TestagramSignature: \[\]/g) || []).length, 8,
    "every D1 continuity operation must require its separately scoped HMAC authentication in addition to Access");
  assert.match(video, /HMAC-SHA256/);
  assert.match(video, /X-Testagram-Signature/);
  assert.equal((video.match(/TestagramSignature: \[\]/g) || []).length, 2,
    "job creation and acknowledgement must both require HMAC signatures");
  assert.match(journal, /D1_JOURNAL_ENABLED/);
  assert.match(journal, /expose only the approved continuity paths after ingress verification/);
  assert.doesNotMatch(publicApi, /\/v1\/journal\//,
    "The private command journal must never be published as a public product API.");

  const worker = lock.repositories["video-worker"];
  assert.equal(worker.d1Journal.enabledByDefault, false);
  assert.equal(worker.d1Journal.runtimeEnabled, false);
  assert.deepEqual(worker.d1Journal.allowedOperations, ["reaction.set.v1", "blogger.blogs.reconcile.v1", "blogger.blog.sync.v1"]);
  assert.equal(worker.d1Journal.maxRequestBytes, 65536);
  assert.equal(worker.d1Journal.maxStateBytes, 16777216);
  assert.equal(worker.d1Journal.privateIngressConfigured, false);
  assert.equal(worker.d1Journal.executesSql, false);
  assert.equal(worker.d1Journal.publicApiAllowed, false);
  assert.ok(worker.sourcePaths.includes("cmd/d1-journal/main.go"));
  assert.ok(worker.sourcePaths.includes("cmd/d1-journal/main_test.go"));
  assert.equal(architecture.runtime.instabox_d1_journal.enabled, false);
  assert.deepEqual(architecture.runtime.instabox_d1_journal.operationAllowlist, ["reaction.set.v1", "blogger.blogs.reconcile.v1", "blogger.blog.sync.v1"]);
  assert.equal(architecture.runtime.instabox_d1_journal.maxRequestBytes, 65536);
  assert.equal(architecture.runtime.instabox_d1_journal.maxStateBytes, 16777216);
  assert.match(governance.api_surfaces.d1_command_journal.status, /D1_JOURNAL_ENABLED remains false/);
  assert.match(governance.api_surfaces.optional_federation_relay.status, /outside the approved VPS runtime boundary/);
});
