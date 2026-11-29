import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const registry = JSON.parse(await readFile(new URL("../contracts/registry/services.json", import.meta.url), "utf8"));
const contract = JSON.parse(await readFile(new URL("../contracts/operations/instabox-wake-recovery-v1.json", import.meta.url), "utf8"));
const expected = new Map([
  ["flutter-client", "Trendyzima/testagram-flutter-client-"],
  ["backend-public", "Trendyzima/Testagram-backend-"],
  ["data-centre-platform", "Trendyzima/Testagram-data-centre-"],
  ["cdn-edge", "Trendyzima/cdn-"],
  ["federation", "Trendyzima/federated-content"],
  ["algorithm", "Trendyzima/the-algorithm"],
]);
assert.equal(contract.contractVersion, "1.0.0");
assert.equal(contract.controlPlane.repository, "Trendyzima/testagram-api");
assert.equal(contract.controlPlane.runtimeHop, false);
assert.deepEqual(new Map(contract.runtimeRepositories.map((item) => [item.id, item.repository])), expected);
assert.deepEqual(new Set(registry.services.map((item) => item.id)), new Set(expected.keys()));
for (const service of registry.services) {
  assert.equal(service.repository, expected.get(service.id), "canonical repository mismatch for " + service.id);
  assert.ok(service.contracts.includes("contracts/operations/instabox-wake-recovery-v1.json"), "missing wake contract reference: " + service.id);
}
assert.deepEqual(contract.edgeRecovery.replay.automaticMethods, ["GET", "HEAD"]);
assert.equal(contract.edgeRecovery.replay.automaticWriteReplay, "allowlist-only");
assert.deepEqual(contract.edgeRecovery.replay.idempotentMutationAllowlist, [{ method: "POST", path: "/api/social/posts", requiresBackendEnforcedIdempotencyKey: true, exactSamePayloadAndKey: true, backendContract: "Only this canonical post-create endpoint may be replayed by the edge after an ambiguous origin failure." }]);
assert.equal(contract.edgeRecovery.readiness.providerReadyIsNotApplicationReady, true);
assert.deepEqual(contract.edgeRecovery.readiness.targetService.requiredFor, ["media.testagram.site", "testagram.site", "www.testagram.site"]);
assert.equal(contract.edgeRecovery.excludedOriginFailures[0].value, "testagram-federation-disabled");
assert.equal(contract.edgeRecovery.excludedOriginFailures[0].action, "Do not invoke provider wake; preserve the intentional fail-closed 503.");
assert.equal(contract.edgeRecovery.coordination.oneProviderOperationPerRecoveryEpoch, true);
assert.equal(contract.edgeRecovery.provider.coordinatorOwner, "Trendyzima/cdn- Worker service testagram-cdn");
assert.equal(contract.edgeRecovery.coordination.namespaceOwner, "The canonical testagram-cdn Worker only; the API gateway delegates to this Worker through a Cloudflare service binding.");
assert.ok(contract.edgeRecovery.prohibitions.some((item) => item.includes("keep-alives")));
console.log("InstaBox wake/recovery contract integrity passed for six runtime repositories and the governance control plane.");
