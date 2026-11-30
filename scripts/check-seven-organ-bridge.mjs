import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const bridge = readJson("../contracts/registry/seven-organ-bridge.json");
const pins = readJson("../contracts/sources.lock.json");
const serviceRegistry = readJson("../contracts/registry/services.json");

assert.equal(bridge.schemaVersion, 1, "unsupported bridge manifest schema");
assert.equal(bridge.bridge, "testagram-seven-organ-bridge");
const expected = new Set([
  "flutter-client", "backend", "data-centre", "cdn",
  "algorithm", "federation", "api-control-plane",
]);
const ids = bridge.repositories.map((repo) => repo.id);
assert.equal(ids.length, 7, "bridge must describe exactly seven repositories");
assert.equal(new Set(ids).size, 7, "duplicate repository identity in bridge manifest");
assert.deepEqual(new Set(ids), expected, "bridge repository set is incomplete or contains an unknown organ");


const product = bridge.productRuntime;
assert.ok(product, "canonical product runtime contract is required");
assert.equal(product.publicProductApi, "https://api.testagram.site");
assert.equal(product.publicProductApiOwner, "backend");
assert.deepEqual(product.clientApiConsumers, ["flutter-client"]);
assert.equal(product.userIdentityAuthority, "backend");
assert.equal(product.sessionAuthority, "backend");
assert.equal(product.canonicalProductDataAuthority, "backend");
assert.equal(product.clientDirectPrivateServiceAccess, false);
assert.equal(product.mediaDeliveryHost, "https://media.testagram.site");
assert.equal(product.mediaDeliveryOwner, "cdn");
assert.equal(product.mediaPolicyAuthority, "backend");
assert.equal(product.federationProtocolHost, "https://testagram.site");
assert.equal(product.federationProtocolOwner, "federation");
assert.deepEqual(new Set(product.backendPrivateIntegrations), new Set(["data-centre", "algorithm", "federation"]));
assert.equal(product.contractGovernanceRepository, "api-control-plane");
assert.equal(product.contractGovernanceRuntime, false);

const services = new Map(serviceRegistry.services.map((service) => [service.id, service]));
assert.equal(services.get("backend-public")?.baseUrl, product.publicProductApi,
  "the one public product API must resolve to the canonical Backend host");
assert.deepEqual(services.get("backend-public")?.consumers, product.clientApiConsumers,
  "only Flutter is a public product API client");
assert.equal(services.get("flutter-client")?.baseUrl, null,
  "Flutter is a client, not a separately hosted product API");
assert.equal(services.get("cdn-edge")?.baseUrl, product.mediaDeliveryHost,
  "media bytes must use the canonical CDN host");
assert.equal(services.get("federation")?.baseUrl, product.federationProtocolHost,
  "external protocol ingress must use the canonical Federation host");
assert.equal(services.get("data-centre-platform")?.baseUrl, "http://platform:8095",
  "Data Centre platform API must remain private");
assert.equal(services.get("algorithm")?.baseUrl, "http://algorithm:8092",
  "Algorithm API must remain private");
assert.equal(services.get("api-control-plane"), undefined,
  "contract governance must not be registered as a runtime service");

const byId = new Map(bridge.repositories.map((repo) => [repo.id, repo]));
const expectedRepositories = new Map([
  ["flutter-client", "Trendyzima/testagram-flutter-client-"],
  ["backend", "Trendyzima/Testagram-backend-"],
  ["data-centre", "Trendyzima/Testagram-data-centre-"],
  ["cdn", "Trendyzima/cdn-"],
  ["algorithm", "Trendyzima/the-algorithm"],
  ["federation", "Trendyzima/federated-content"],
  ["api-control-plane", "Trendyzima/testagram-api"],
]);
for (const repo of bridge.repositories) {
  assert.equal(repo.fullName, expectedRepositories.get(repo.id), `${repo.id}: repository identity mismatch`);
  assert.equal(repo.defaultBranch, "main", `${repo.id}: unexpected default branch`);
  assert.ok(repo.fullName.startsWith("Trendyzima/"), `${repo.id}: unexpected repository owner`);
  assert.ok(Array.isArray(repo.mergedPullRequests), `${repo.id}: merged PR evidence must be an array`);
  if (repo.kind === "runtime") {
    assert.ok(repo.sourcePinKey, `${repo.id}: runtime organ missing source pin key`);
    const pin = pins.repositories[repo.sourcePinKey];
    assert.ok(pin, `${repo.id}: source pin missing from contracts/sources.lock.json`);
    assert.equal(pin.fullName, repo.fullName, `${repo.id}: source pin repository mismatch`);
    assert.match(repo.mainCommit, /^[0-9a-f]{40}$/, `${repo.id}: invalid mainline commit`);
    assert.match(pin.ref, /^[0-9a-f]{40}$/, `${repo.id}: invalid source pin commit`);
    if (repo.candidateCommit) {
      assert.match(repo.candidateCommit, /^[0-9a-f]{40}$/, `${repo.id}: invalid candidate commit`);
      assert.equal(pin.ref, repo.candidateCommit, `${repo.id}: source pin must match the explicit review candidate`);
      assert.notEqual(repo.candidateCommit, repo.mainCommit, `${repo.id}: candidate must not be represented as merged mainline`);
      assert.ok(Number.isInteger(repo.candidatePullRequest) && repo.candidatePullRequest > 0, `${repo.id}: candidate PR evidence missing`);
      assert.ok(!repo.mergedPullRequests.includes(repo.candidatePullRequest), `${repo.id}: unmerged candidate PR cannot be listed as merged`);
    } else {
      assert.equal(pin.ref, repo.mainCommit, `${repo.id}: bridge mainline commit and source pin differ`);
    }
    assert.ok(Array.isArray(pin.sourcePaths) && pin.sourcePaths.length > 0, `${repo.id}: source path inventory missing`);
    assert.equal(new Set(pin.sourcePaths).size, pin.sourcePaths.length, `${repo.id}: duplicate source path in immutable inventory`);
    for (const sourcePath of pin.sourcePaths) {
      assert.ok(typeof sourcePath === "string" && sourcePath.length > 0, `${repo.id}: invalid source path`);
      assert.ok(!sourcePath.startsWith("/") && !sourcePath.split("/").includes(".."), `${repo.id}: source path escapes organ checkout`);
    }
  } else {
    assert.equal(repo.id, "api-control-plane", "only the API control plane may be non-runtime");
    assert.equal(repo.kind, "governance");
    assert.equal(repo.sourcePinKey, null, "control plane must not pin itself as a runtime provider");
    assert.equal(repo.mainCommit, null, "control plane must not self-pin its own commit; its main branch is authoritative");
  }
}

const expectedRuntimeEdges = new Set([
  "flutter-client->backend",
  "flutter-client->cdn",
  "backend->data-centre",
  "backend->cdn",
  "backend->algorithm",
  "backend->federation",
]);
const actualRuntimeEdges = bridge.runtimeEdges.map((edge) => `${edge.from}->${edge.to}`);
assert.equal(actualRuntimeEdges.length, expectedRuntimeEdges.size, "unexpected runtime edge count");
assert.equal(new Set(actualRuntimeEdges).size, actualRuntimeEdges.length, "duplicate runtime edge");
assert.deepEqual(new Set(actualRuntimeEdges), expectedRuntimeEdges, "runtime wiring differs from the approved seven-organ topology");
for (const edge of bridge.runtimeEdges) {
  assert.ok(byId.has(edge.from) && byId.has(edge.to), "runtime edge references an unknown organ");
  assert.notEqual(edge.from, "api-control-plane", "API control plane must never be a runtime caller");
  assert.notEqual(edge.to, "api-control-plane", "API control plane must never be a runtime dependency");
  assert.ok(typeof edge.contract === "string" && edge.contract.trim().length >= 12, "runtime edge must name its explicit contract");
}
const expectedGovernanceTargets = new Set([
  "flutter-client", "backend", "data-centre", "cdn", "algorithm", "federation",
]);
const actualGovernanceTargets = bridge.governanceEdges.map((edge) => edge.to);
assert.equal(actualGovernanceTargets.length, expectedGovernanceTargets.size, "unexpected governance edge count");
assert.equal(new Set(actualGovernanceTargets).size, actualGovernanceTargets.length, "duplicate governance edge");
assert.deepEqual(new Set(actualGovernanceTargets), expectedGovernanceTargets, "control plane must govern each runtime organ exactly once");
for (const edge of bridge.governanceEdges) {
  assert.equal(edge.from, "api-control-plane", "governance edges must originate at the API control plane");
  assert.ok(byId.has(edge.to) && edge.to !== "api-control-plane", "invalid governance target");
  assert.ok(typeof edge.contract === "string" && edge.contract.trim().length >= 12, "governance edge must name its explicit contract");
}
assert.ok(bridge.invariants.some((item) => item.includes("Backend is the canonical identity")));
assert.ok(bridge.invariants.some((item) => item.includes("never a runtime gateway")));
assert.ok(!JSON.stringify(bridge).toLowerCase().includes("supabase"), "unapproved external provider reference");
assert.ok(!JSON.stringify(bridge).toLowerCase().includes("xclone"), "unapproved external product reference");

console.log("Seven-organ bridge manifest, six immutable runtime pins, topology and trust boundaries: PASS");
