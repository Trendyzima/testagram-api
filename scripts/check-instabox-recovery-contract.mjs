import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const registry = JSON.parse(await read("../contracts/registry/services.json"));
const contract = JSON.parse(await read("../contracts/operations/instabox-wake-recovery-v1.json"));
const expected = new Map([
  ["backend-public", "Trendyzima/Testagram-backend-"],
  ["flutter-client", "Trendyzima/testagram-flutter-client-"],
  ["data-centre-platform", "Trendyzima/Testagram-data-centre-"],
  ["cdn-edge", "Trendyzima/cdn-"],
  ["federation", "Trendyzima/federated-content"],
  ["algorithm", "Trendyzima/the-algorithm"],
]);
assert.equal(contract.contractVersion, "1.0.0");
assert.equal(contract.controlPlane.repository, "Trendyzima/testagram-api");
assert.equal(contract.controlPlane.runtimeHop, false);
assert.deepEqual(new Set(contract.runtimeRepositories.map((item) => item.id)), new Set(expected.keys()));
for (const service of registry.services) {
  assert.equal(service.repository, expected.get(service.id), "canonical repository mismatch for " + service.id);
  assert.ok(service.contracts.includes("contracts/operations/instabox-wake-recovery-v1.json"), "missing wake contract reference: " + service.id);
}
assert.deepEqual(contract.edgeRecovery.replay.automaticMethods, ["GET", "HEAD"]);
assert.equal(contract.edgeRecovery.replay.automaticWriteReplay, "allowlist-only");
assert.deepEqual(contract.edgeRecovery.replay.idempotentMutationAllowlist, [
  {
    "method": "POST",
    "path": "/api/social/posts",
    "requiresBackendEnforcedIdempotencyKey": true,
    "exactSamePayloadAndKey": true,
    "backendContract": "This canonical post-create endpoint is one of exactly two explicit edge-replayable writes. It requires the original Backend-enforced idempotency key and identical payload on at most one retry; no other post or generic keyed mutation is replayable."
  },
  {
    "method": "POST",
    "path": "/api/wallet/mpesa/callback",
    "requiresBackendEnforcedIdempotencyKey": false,
    "exactSamePayloadAndKey": true,
    "maxEdgeReplays": 1,
    "backendContract": "CheckoutRequestID identifies the top-up; Backend independently verifies the ResultCode with Safaricom STK Push Query, serializes settlement with SELECT FOR UPDATE, and returns Already settled for duplicates."
  }
]);
assert.equal(contract.edgeRecovery.readiness.providerReadyIsNotApplicationReady, true);
assert.deepEqual(contract.edgeRecovery.readiness.targetService.requiredFor, ["media.testagram.site", "testagram.site", "www.testagram.site"]);
assert.equal(contract.edgeRecovery.excludedOriginFailures[0].value, "testagram-federation-disabled");
assert.equal(contract.edgeRecovery.coordination.oneProviderOperationPerRecoveryEpoch, true);
assert.equal(contract.edgeRecovery.provider.coordinatorOwner, "Trendyzima/cdn- Worker service testagram-cdn");
assert.equal(contract.edgeRecovery.coordination.namespaceOwner, "The canonical testagram-cdn Worker only; the API gateway delegates to this Worker through a Cloudflare service binding.");
assert.ok(contract.edgeRecovery.prohibitions.some((item) => item.includes("keep-alives")));
assert.equal(contract.edgeRecovery.watchdog.schedule, "disabled");
assert.equal(contract.edgeRecovery.watchdog.trigger, "operator-dispatched only");
assert.equal(contract.edgeRecovery.watchdog.dryRunDefault, true);
assert.equal(contract.edgeRecovery.watchdog.automaticLifecycleRecoveryDefault, false);
assert.deepEqual(contract.edgeRecovery.publicEntrypoints, [
  "https://api.testagram.site",
  "https://media.testagram.site",
  "https://testagram.site",
  "https://www.testagram.site",
]);
assert.equal(contract.edgeRecovery.emailTransport.current, "Backend native direct-MX SMTP");
assert.ok(contract.edgeRecovery.emailTransport.feedback.includes("/internal/mail/bounce"));
assert.ok(contract.edgeRecovery.asynchronousIngress.some((item) => item.source === "Cloudflare Email Bounce Worker" && item.path === "https://api.testagram.site/internal/mail/bounce"));

// Cross-repository source guards run against the exact immutable revisions
// checked out by the source checkout workflow.
const [
  backendGateway,
  backendGatewayTests,
  lockedAcceptance,
  backendWrangler,
  backendGatewayWorkflow,
  backendWatchdogWorkflow,
  backendWatchdogScript,
  backendMain,
  backendMpesa,
  backendEnvExample,
  backendCompose,
  bounceWorker,
  bounceHandler,
  cdnWorker,
  cdnWorkerTests,
  flutterApi,
  flutterAuth,
  dataCentreCompose,
  federationInbox,
  federationDelivery,
  federationDeliveryTests,
  federationStore,
  federationEnv,
  algorithmContract,
] = await Promise.all([
  read("../source-repos/backend/infra/cloudflare-api-gateway/src/index.mjs"),
  read("../source-repos/backend/infra/cloudflare-api-gateway/test/index.test.mjs"),
  read("../docs/integration/locked-seven-repository-acceptance.md"),
  read("../source-repos/backend/infra/cloudflare-api-gateway/wrangler.toml"),
  read("../source-repos/backend/.github/workflows/cloudflare-api-gateway.yml"),
  read("../source-repos/backend/.github/workflows/instabox-vps-watchdog.yml"),
  read("../source-repos/backend/scripts/instabox_watchdog.py"),
  read("../source-repos/backend/cmd/api/main.go"),
  read("../source-repos/backend/cmd/api/wallet_mpesa.go"),
  read("../source-repos/backend/deploy/self-hosted/.env.example"),
  read("../source-repos/backend/deploy/self-hosted/docker-compose.yml"),
  read("../source-repos/backend/cloudflare/email-bounce-worker/src/index.ts"),
  read("../source-repos/backend/cmd/api/mail_bounce_http.go"),
  read("../source-repos/cdn/cloudflare/worker.js"),
  read("../source-repos/cdn/cloudflare/worker.test.js"),
  read("../source-repos/flutter-client/lib/core/backend_api.dart"),
  read("../source-repos/flutter-client/lib/core/auth/native_auth_client.dart"),
  read("../source-repos/data-centre/backend/docker-compose.yml"),
  read("../source-repos/federation/internal/worker/inbox.go"),
  read("../source-repos/federation/internal/worker/delivery.go"),
  read("../source-repos/federation/internal/worker/delivery_test.go"),
  read("../source-repos/federation/internal/store/store.go"),
  read("../source-repos/federation/.env.example"),
  read("../source-repos/algorithm/testagram-feed/API-CONTRACT.md"),
]);

assert.match(lockedAcceptance, /complete edge write-replay allowlist contains exactly two entries/);
assert.match(lockedAcceptance, /POST \/api\/wallet\/mpesa\/callback/);
assert.doesNotMatch(lockedAcceptance, /The sole edge replay allowlist is POST \/api\/social\/posts/);

assert.match(backendGateway, /CANONICAL_RECOVERY_EDGE/);
assert.match(backendGateway, /canonicalEdge\.fetch/);
assert.match(backendGatewayTests, /delegates API requests to the canonical CDN Worker with trusted edge headers/);
assert.match(backendGatewayTests, /rejects an unsafe origin or malformed edge token before calling the canonical Worker/);
assert.ok(backendGatewayTests.includes("https://8080-agq4me2xgrgx5ge52ts437tqea.instabox.tech"), "Backend edge regression must reject the retired 8080 origin");
assert.match(backendGatewayTests, /routes native SMTP bounce reports through the canonical recovery edge without replaying the signed POST/);
assert.doesNotMatch(backendGateway, /export class RecoveryCoordinator|function wakeMachine|async queue\(batch, env\)/);
assert.match(backendWrangler, /service = "testagram-cdn"/);
assert.doesNotMatch(backendWrangler, /queues\.consumers/);
assert.doesNotMatch(backendGatewayWorkflow, /queues subscription create testagram-mail-delivery-events/);
assert.match(backendGatewayWorkflow, /queues subscription update testagram-mail-delivery-events --id/);
assert.match(backendGatewayWorkflow, /--enabled false/);
assert.doesNotMatch(backendWatchdogWorkflow, /^\s*schedule:/m);
assert.match(backendWatchdogWorkflow, /if: github\.event_name == 'workflow_dispatch'/);
assert.match(backendWatchdogWorkflow, /vars\.WATCHDOG_AUTO_RECOVERY_ENABLED \|\| 'false'/);
assert.match(backendWatchdogWorkflow, /default: true/);
assert.match(backendWatchdogWorkflow, /No scheduled health pings, pause\/resume cycling, or artificial activity/);
assert.match(backendWatchdogScript, /if desired != "running":/);
assert.match(backendWatchdogScript, /Idle auto-suspension is normally recovered by genuine public traffic\./);
assert.match(backendWatchdogScript, /suspended machine left to InstaBox native wake-on-request/);
assert.match(backendWatchdogScript, /Only provider-confirmed auto-suspension can use the dedicated wake/);
assert.match(backendMain, /nativeBounceIngressPath/);
assert.match(backendMain, /nativeBounceHTTP/);
assert.match(backendMpesa, /verifyMpesaSuccess/);
assert.match(backendMpesa, /SELECT status FROM testagram_local.wallet_topups WHERE id=\$1 FOR UPDATE/);
assert.match(backendMpesa, /Already settled/);
assert.ok(backendEnvExample.includes("MPESA_CALLBACK_URL=https://api.testagram.site/api/wallet/mpesa/callback"));
assert.match(backendCompose, /MPESA_CALLBACK_URL: \$\{MPESA_CALLBACK_URL:-\}/);
assert.match(bounceWorker, /TESTAGRAM_BOUNCE_INGRESS_URL/);
assert.match(bounceWorker, /MAX_DELIVERY_ATTEMPTS/);
assert.match(bounceWorker, /setAlarm/);
assert.match(bounceHandler, /nativeBounceIngressMAC/);
assert.match(cdnWorker, /async function wakeMachine/);
assert.match(cdnWorker, /async function waitForApplicationReadiness/);
assert.match(cdnWorker, /async function waitForTargetOriginReadiness/);
assert.match(cdnWorker, /idempotentMpesaCallback/);
assert.ok(cdnWorker.includes("/api/wallet/mpesa/callback"));
assert.match(cdnWorker, /testagram-federation-disabled/);
assert.match(cdnWorker, /export class RecoveryCoordinator/);
assert.match(cdnWorker, /x-testagram-recovery/);
assert.deepEqual(contract.edgeRecovery.originFailureStatuses, [502, 503, 504, 520, 521, 522, 523, 524, 525, 526]);
assert.ok(cdnWorker.includes("const ORIGIN_GATEWAY_FAILURE_STATUSES = new Set(["));
assert.doesNotMatch(cdnWorker, /only currently replay-safe mutation contract/);
assert.match(cdnWorkerTests, /wakes InstaBox for every configured Cloudflare origin-connectivity status/);
assert.ok(cdnWorkerTests.includes("[502, 503, 504, 520, 521, 522, 523, 524, 525, 526]"));
assert.match(cdnWorkerTests, /every public hostname enters the same InstaBox wake path on a genuine origin outage/);
assert.match(cdnWorkerTests, /does not wake an already-running machine for the deliberate federation-disabled 503/);
assert.match(flutterApi, /replaySafe/);
assert.match(flutterApi, /x-testagram-recovery/);
assert.match(flutterApi, /API_ORIGIN_RETRY_READY/);
assert.match(flutterAuth, /x-testagram-recovery/);
assert.match((await read("../source-repos/cdn/cloudflare/worker.test.js")), /replays the idempotent M-Pesa provider callback after InstaBox wakes/);
assert.doesNotMatch(dataCentreCompose, /INSTABOX_API_KEY|api\.instabox\.sh/i);
assert.doesNotMatch(federationEnv, /INSTABOX_API_KEY|api\.instabox\.sh/i);
assert.match(federationInbox, /LeaseToken/);
assert.match(federationInbox, /AckInbox/);
assert.match(federationInbox, /FailInbox/);
assert.match(federationStore, /RecordOutboxDeadLetter/);
assert.match(federationStore, /SaveSyncCursor/);
assert.match(federationStore, /EnqueueOutbox/);
assert.match(federationDelivery, /ClaimDeliveries/);
assert.match(federationDelivery, /AckDelivery/);
assert.match(federationDelivery, /FailDelivery/);
assert.match(federationDeliveryTests, /TestDeliveryWorkerSignsAndAcknowledgesSuccessfulDelivery/);
assert.match(federationDeliveryTests, /TestDeliveryWorkerRetriesTemporaryFailuresAndDeadLettersPermanentFailures/);
assert.match(algorithmContract, /safe chronological fallback/i);
assert.doesNotMatch(algorithmContract, /INSTABOX_API_KEY|api\.instabox\.sh/i);

console.log("InstaBox wake/recovery contract integrity passed: six runtime repositories, one control plane, one canonical coordinator, safe retry rules and private-organ boundaries.");
