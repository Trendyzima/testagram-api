import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

const lock = JSON.parse(readFileSync("contracts/sources.lock.json", "utf8"));
const registry = JSON.parse(readFileSync("contracts/registry/services.json", "utf8"));
const required = ["backend", "data-centre", "cdn", "flutter-client", "federation", "algorithm"];
const fail = [];
function normalizeOpenAPIPath(path) {
  return path.replace(/\{[^}]+\}/g, "{}");
}
function hasOpenAPIOperation(spec, path, method) {
  const wanted = normalizeOpenAPIPath(path);
  const lines = spec.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^  (\/[^:]+):$/);
    if (!match || normalizeOpenAPIPath(match[1]) !== wanted) continue;
    let end = index + 1;
    while (end < lines.length && !/^  \//.test(lines[end])) end += 1;
    return lines.slice(index, end).some((line) => line.trim() === method + ":");
  }
  return false;
}

const keys = Object.keys(lock.repositories).sort();
const allowedKeys = [...required].sort();
if (required.some((key) => !keys.includes(key)) || keys.some((key) => !allowedKeys.includes(key))) {
  fail.push(`Expected exactly six native runtime repositories; found: ${keys.join(", ")}`);
}
const registryRepos = new Set(registry.services.map((s) => s.repository.toLowerCase()));
const serviceIds = new Set();
for (const service of registry.services) {
  if (serviceIds.has(service.id)) fail.push(`Duplicate service registry ID: ${service.id}`);
  serviceIds.add(service.id);
  if (!service.status || !service.role || !service.repository) fail.push(`Incomplete service registry entry: ${service.id}`);
  if (!Array.isArray(service.contracts) || service.contracts.length === 0) fail.push(`No contract references registered for: ${service.id}`);
  for (const contractPath of service.contracts || []) {
    if (!existsSync(resolve(contractPath))) fail.push(`${service.id}: contract reference missing: ${contractPath}`);
  }
}
if (registry.services.length !== 6) fail.push(`Expected six runtime services; found ${registry.services.length}`);
for (const key of required) {
  const entry = lock.repositories[key];
  if (!entry) continue;
  if (!/^[a-f0-9]{40}$/.test(entry.ref)) fail.push(`${key}: ref must be a full immutable commit SHA`);
  const root = resolve(entry.checkoutPath);
  if (!existsSync(root)) {
    fail.push(`${key}: checkout missing at ${entry.checkoutPath}`);
    continue;
  }
  try {
    const actual = execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    if (actual !== entry.ref) fail.push(`${key}: checkout ${actual} does not match pinned ${entry.ref}`);
  } catch {
    fail.push(`${key}: cannot read checked-out git revision`);
  }
  for (const sourcePath of entry.sourcePaths) {
    if (!existsSync(resolve(root, sourcePath))) fail.push(`${key}: pinned source path missing: ${sourcePath}`);
  }
  const repoName = entry.fullName.toLowerCase();
  if (!registryRepos.has(repoName)) fail.push(`${key}: repository missing from service registry`);
}

for (const snapshot of lock.snapshots) {
  const entry = lock.repositories[snapshot.repository];
  if (!entry) {
    fail.push(`Snapshot references unknown repository: ${snapshot.repository}`);
    continue;
  }
  const source = resolve(entry.checkoutPath, snapshot.sourcePath);
  const target = resolve(snapshot.snapshotPath);
  if (!existsSync(source) || !existsSync(target)) {
    fail.push(`Snapshot source or target missing: ${snapshot.sourcePath} -> ${snapshot.snapshotPath}`);
    continue;
  }
  const sourceText = readFileSync(source, "utf8").replace(/\r\n/g, "\n");
  const targetText = readFileSync(target, "utf8").replace(/\r\n/g, "\n");
  if (sourceText !== targetText) fail.push(`Snapshot drift: ${snapshot.snapshotPath} differs from pinned ${snapshot.repository}:${snapshot.sourcePath}`);
}

// The Data Centre media API is a three-party contract: Backend client, OpenAPI
// snapshot, and Data Centre provider handlers must expose the same five routes.
const backendMediaClient = readFileSync(resolve(lock.repositories.backend.checkoutPath, "internal/datacentreclient/client.go"), "utf8");
const backendMediaTests = readFileSync(resolve(lock.repositories.backend.checkoutPath, "internal/datacentreclient/client_test.go"), "utf8");
const dataCentreMediaServer = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/services/media/main.go"), "utf8");
const dataCentreMediaOpenAPI = readFileSync("contracts/upstream/datacentre/media-lifecycle-v1.openapi.yaml", "utf8");
const mediaRoutes = [
  { path: "/internal/v1/media/readyz", method: "GET", client: `get(ctx, c.prefix+"/readyz"`, provider: 'mux.HandleFunc("/internal/v1/media/readyz"' },
  { path: "/internal/v1/media/upload-url", method: "POST", client: "post(ctx,", provider: 'mux.HandleFunc("/internal/v1/media/upload-url"' },
  { path: "/internal/v1/media/verify", method: "POST", client: "post(ctx,", provider: 'mux.HandleFunc("/internal/v1/media/verify"' },
  { path: "/internal/v1/media/status", method: "GET", client: "get(ctx,", provider: 'mux.HandleFunc("/internal/v1/media/status"' },
  { path: "/internal/v1/media/download-url", method: "POST", client: "post(ctx,", provider: 'mux.HandleFunc("/internal/v1/media/download-url"' },
  { path: "/internal/v1/media/delete", method: "POST", client: "post(ctx,", provider: 'mux.HandleFunc("/internal/v1/media/delete"' },
];
for (const route of mediaRoutes) {
  const clientSuffix = route.path.slice("/internal/v1/media".length);
  const clientRouteMarker = route.path.endsWith("/status")
    ? `c.prefix+"${clientSuffix}?"`
    : `c.prefix+"${clientSuffix}"`;
  if (!backendMediaClient.includes(clientRouteMarker)) fail.push(`Backend Data Centre client missing route suffix: ${clientSuffix}`);
  if (!dataCentreMediaServer.includes(route.provider)) fail.push(`Data Centre media server missing handler: ${route.path}`);
  if (!dataCentreMediaOpenAPI.includes(route.path)) fail.push(`Data Centre media OpenAPI missing route: ${route.path}`);
  if (!dataCentreMediaOpenAPI.includes(`  ${route.path}:\n    ${route.method.toLowerCase()}:`)) fail.push(`Data Centre media OpenAPI method mismatch: ${route.method} ${route.path}`);
  if (!backendMediaTests.includes(route.path)) fail.push(`Backend Data Centre client tests missing route coverage: ${route.path}`);
}
if (!backendMediaClient.includes('"X-Testagram-API-Version"')) fail.push("Backend Data Centre client must send X-Testagram-API-Version");
if (!dataCentreMediaServer.includes('r.Header.Get("X-Testagram-API-Version")')) fail.push("Data Centre media server must enforce X-Testagram-API-Version");

const identityEvidenceOpenAPI = readFileSync("contracts/upstream/datacentre/identity-evidence-v1.openapi.yaml", "utf8");
const identityEvidenceTests = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/services/media/main_test.go"), "utf8");
const backendAPIEntry = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/main.go"), "utf8");
const identityEvidenceRoutes = [
  ["/internal/v1/identity-evidence/readyz", "s.identityReady"],
  ["/internal/v1/identity-evidence/upload-url", "s.uploadURL"],
  ["/internal/v1/identity-evidence/verify", "s.verify"],
  ["/internal/v1/identity-evidence/status", "s.status"],
  ["/internal/v1/identity-evidence/download-url", "s.downloadURL"],
  ["/internal/v1/identity-evidence/delete", "s.delete"],
];
for (const [path, handler] of identityEvidenceRoutes) {
  if (!dataCentreMediaServer.includes(`mux.HandleFunc("${path}",${handler})`)) fail.push(`Data Centre identity-evidence provider missing route: ${path}`);
  if (!identityEvidenceOpenAPI.includes(`${path}:`)) fail.push(`Data Centre identity-evidence OpenAPI missing route: ${path}`);
}
for (const [label, source, marker] of [
  ["Backend Data Centre identity client", backendMediaClient, 'c.prefix = "/internal/v1/identity-evidence"'],
  ["Backend identity-evidence config", backendAPIEntry, 'env("IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN", "")'],
  ["Backend identity-evidence config", backendAPIEntry, "NewIdentityEvidenceClient(dataCentreURL, identityEvidenceToken"],
  ["Backend identity-evidence config", backendAPIEntry, "must be distinct from FRESH_DATA_CENTRE_INTERNAL_TOKEN"],
  ["Data Centre identity-evidence auth", dataCentreMediaServer, 'strings.HasPrefix(r.URL.Path,"/internal/v1/identity-evidence/")'],
  ["Data Centre identity-evidence auth", dataCentreMediaServer, "expected=s.cfg.identityToken"],
  ["Data Centre identity-evidence OpenAPI", identityEvidenceOpenAPI, "IdentityEvidenceBearer"],
  ["Data Centre identity-evidence OpenAPI", identityEvidenceOpenAPI, "identity-evidence-private"],
  ["Data Centre identity-evidence tests", identityEvidenceTests, "TestIdentityEvidenceNamespaceRequiresDedicatedRoute"],
  ["Data Centre identity-evidence tests", identityEvidenceTests, "TestIdentityEvidenceReadinessRequiresDedicatedCredential"],
  ["Data Centre identity-evidence tests", identityEvidenceTests, "TestIdentityEvidenceNamespaceIsPrivateAndBoundToApplication"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing isolated identity-evidence contract marker: ${marker}`);
}
const backendDataCentreClient = backendMediaClient;
const dataCentreVideoAuth = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/services/video/native_auth.go"), "utf8");
const dataCentreVideoMain = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/services/video/main.go"), "utf8");
const dataCentreNotification = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/services/notification/main.go"), "utf8");
for (const [label, source, marker] of [
  ["Backend Data Centre media client", backendDataCentreClient, 'req.Header.Set("Authorization", "Bearer "+c.token)'],
  ["Backend Data Centre media client", backendDataCentreClient, 'req.Header.Set("X-Request-ID", requestID())'],
  ["Backend Data Centre media client", backendDataCentreClient, "Timeout: 10 * time.Second"],
  ["Backend Data Centre media client", backendDataCentreClient, "http.ErrUseLastResponse"],
  ["Data Centre video auth", dataCentreVideoMain, 'os.Getenv("TESTAGRAM_AUTH_JWT_SECRET")'],
  ["Data Centre video auth", dataCentreVideoAuth, "nativeauth.ParseAccessToken"],
  ["Data Centre video auth", dataCentreVideoAuth, "nativeauth.ResolveUserID"],
  ["Data Centre notification auth", dataCentreNotification, 'mustEnv("TESTAGRAM_AUTH_JWT_SECRET")'],
  ["Data Centre notification auth", dataCentreNotification, "nativeauth.ResolveUserID"],
  ["Data Centre notification auth", dataCentreNotification, "context.WithTimeout(r.Context(), 4*time.Second)"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing native identity/private service wiring marker: ${marker}`);
}


 // Deployment wiring is part of the Backend <-> Data Centre contract.
 // Ordinary media credentials are provisioned behind their own explicit media
 // gates. Identity-evidence is a separate opt-in capability: a normal rollout
 // must leave its service token and dedicated bucket credentials empty.
 const backendCompose = readFileSync(resolve(lock.repositories.backend.checkoutPath, "deploy/self-hosted/docker-compose.yml"), "utf8");
 const backendDeploy = readFileSync(resolve(lock.repositories.backend.checkoutPath, "scripts/start-instabox-deployment.sh"), "utf8");
 const identityEvidenceStorage = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/identity_evidence_storage.go"), "utf8");
 const backendNativeSessions = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/native_sessions.go"), "utf8");
 const backendMainTests = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/main_test.go"), "utf8");
 const backendNativeSessionTests = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/native_auth_sessions_integration_test.go"), "utf8");
 const backendNativeAuthBoundary = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/native_auth_boundary.go"), "utf8");
 const backendNativeAuthBoundaryTests = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/native_auth_boundary_test.go"), "utf8");
 const backendDataCentreEnvExample = readFileSync(resolve(lock.repositories.backend.checkoutPath, "deploy/self-hosted/.env.example"), "utf8");
 const dataCentreCompose = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/docker-compose.yml"), "utf8");
 for (const variable of ["FRESH_MEDIA_ENABLED", "DATA_CENTRE_MEDIA_API_URL", "FRESH_DATA_CENTRE_INTERNAL_TOKEN"]) {
   if (!backendCompose.includes(variable)) fail.push(`Backend Compose missing Data Centre media variable: ${variable}`);
   if (!backendDataCentreEnvExample.includes(variable)) fail.push(`Backend env example missing Data Centre media variable: ${variable}`);
 }
 if (!backendDataCentreEnvExample.includes("DATA_CENTRE_MEDIA_API_URL=http://media:8096")) fail.push("Backend env example must use the private media service DNS endpoint");
 if (!dataCentreCompose.includes("MEDIA_INTERNAL_TOKEN: ${FRESH_DATA_CENTRE_INTERNAL_TOKEN:-}")) fail.push("Data Centre media service token must use FRESH_DATA_CENTRE_INTERNAL_TOKEN");
 if (!dataCentreCompose.includes("IDENTITY_EVIDENCE_INTERNAL_TOKEN: ${IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN:-}")) fail.push("Data Centre identity-evidence token must be an optional empty-by-default setting");
 if (!backendCompose.includes("IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN: ${IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN:-}")) fail.push("Backend identity-evidence token must be optional and empty by default");
 if (backendDeploy.includes("ensure_random_secret IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN")) fail.push("Ordinary Backend deployment must not generate or require an identity-evidence token");
 if (backendDeploy.includes('write_env_value IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN "$IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN"') ||
     backendDeploy.includes('write_dc_env_value IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN "$IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN"')) fail.push("Ordinary Backend deployment must not provision identity-evidence credentials into either runtime");
 if (!backendDeploy.includes('write_env_value IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN ""') ||
     !backendDeploy.includes('write_dc_env_value IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN ""')) fail.push("Ordinary deployment must explicitly clear stale identity-evidence tokens in Backend and Data Centre environments");
 if (backendDeploy.includes('verify_container_env "$BASE_ENV" "$BASE_COMPOSE" api IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN') ||
     backendDeploy.includes('verify_container_env "$DC_ENV" "$DATACENTRE/backend/docker-compose.yml" media IDENTITY_EVIDENCE_INTERNAL_TOKEN')) fail.push("Ordinary deployment must not make identity-evidence token verification a release gate");
 if (!backendDeploy.includes('write_dc_env_value B2_S3_IDENTITY_EVIDENCE_PRIVATE_BUCKET ""') ||
     !backendDeploy.includes('write_dc_env_value B2_S3_IDENTITY_EVIDENCE_ACCESS_KEY_ID ""') ||
     !backendDeploy.includes('write_dc_env_value B2_S3_IDENTITY_EVIDENCE_SECRET_ACCESS_KEY ""')) fail.push("Ordinary deployment must clear dedicated identity-evidence bucket credentials");
 if (!backendAPIEntry.includes('identityEvidenceToken := env("IDENTITY_EVIDENCE_DATA_CENTRE_INTERNAL_TOKEN", "")') ||
     !backendAPIEntry.includes("if identityEvidenceToken != \"\" {")) fail.push("Backend identity-evidence client must be initialized only when its explicit optional token is supplied");
 if (!backendAPIEntry.includes("if s.identityEvidenceStorageConfigured() {")) fail.push("Backend identity-evidence upload routes must be registered only when optional storage is configured");
 if (!backendAPIEntry.includes("if svc.identityEvidenceStorageConfigured() {") ||
     !backendAPIEntry.includes("go svc.runIdentityEvidenceRetentionWorker(signalCtx)")) fail.push("Backend identity-evidence retention worker must start only when optional storage is configured");
 if (!backendAPIEntry.includes("identity evidence retention worker remains stopped; optional identity-evidence storage is disabled")) fail.push("Backend must explicitly keep the identity-evidence retention worker stopped when the optional capability is disabled");

 if (!dataCentreMediaServer.includes("cfg.identityEnabled = cfg.identityToken != \"\"") ||
     !dataCentreMediaServer.includes("identityRoute && !s.cfg.identityEnabled")) fail.push("Data Centre identity-evidence routes must remain disabled without the optional dedicated token");
 if (!identityEvidenceTests.includes("TestIdentityEvidenceRoutesAreInaccessibleWhenFeatureDisabled")) fail.push("Data Centre must test that identity-evidence routes are inaccessible when the feature is disabled");
 if (!dataCentreMediaServer.includes("where ($1::boolean or o.namespace <> 'identity-evidence-private')") ||
     !dataCentreMediaServer.includes("s.cfg.identityEnabled).Scan")) fail.push("Data Centre outbox worker must not select identity-evidence jobs while the optional capability is disabled");

 for (const forbidden of ["testagram_identity.native_registration_provisioning", "lockNativeProvisioningAllowsAccess"]) {
   if (backendNativeSessions.includes(forbidden)) fail.push(`Native session lifecycle still depends on optional identity provisioning: ${forbidden}`);
 }
 if (!backendAPIEntry.includes("nativeAuthReadinessRelations()")) fail.push("Backend native-auth readiness must enumerate only canonical auth/profile relations");
 if (backendAPIEntry.includes('"testagram_identity.native_registration_provisioning"')) fail.push("Backend native-auth readiness must not require the optional identity-provisioning relation");
 if (!backendMainTests.includes("TestNativeAuthReadinessDoesNotRequireIdentityProvisioningSchema")) fail.push("Backend must regression-test identity-independent native-auth readiness");
 if (!backendNativeSessionTests.includes("TestNativeAuthSessionSourceDoesNotDependOnIdentityProvisioningSchema")) fail.push("Backend must regression-test identity-independent session creation/validation");
 if (!backendNativeAuthBoundary.includes("This protected capability requires separate identity review and two-person approval. Basic Testagram account access does not.")) fail.push("Backend identity-approval denial must be scoped to protected capabilities, not global account access");
 if (!backendNativeAuthBoundaryTests.includes("Basic Testagram account access does not")) fail.push("Backend must regression-test that identity approval error copy does not imply a basic-account requirement");


 if (!backendDeploy.includes('write_dc_env_value FRESH_DATA_CENTRE_INTERNAL_TOKEN "$FRESH_DATA_CENTRE_INTERNAL_TOKEN"')) fail.push("Backend deployment must provision the same private media token into the Data Centre runtime env");
 if (!backendDeploy.includes('MEDIA_DATABASE_USER="$(read_dc_env_value MEDIA_DATABASE_USER)"') ||
     !backendDeploy.includes('MEDIA_DATABASE_PASSWORD="$(read_dc_env_value MEDIA_DATABASE_PASSWORD)"') ||
     !backendDeploy.includes('write_dc_env_value MEDIA_DATABASE_URL "$MEDIA_DATABASE_URL"') ||
     !backendDeploy.includes('postgresql://${MEDIA_DATABASE_USER}:${MEDIA_DATABASE_PASSWORD}@federation-db:5432/${MEDIA_DATABASE_NAME}?sslmode=disable')) {
   fail.push("Backend deployment must provision the dedicated media database URL with its persistent least-privilege role");
 }
 if (!backendDeploy.includes('if [[ "${DATA_CENTRE_MEDIA_ENABLED:-false}" == "true" ]]; then')) fail.push("Data Centre ordinary-media provider credentials must be provisioned only behind DATA_CENTRE_MEDIA_ENABLED");
 if (!backendDeploy.includes('if [[ "$FRESH_MEDIA_ENABLED" == "true" && "$DATA_CENTRE_MEDIA_ENABLED" != "true" ]]; then')) fail.push("Backend deployment must require the Data Centre media profile when fresh media uploads are enabled");
 if (!dataCentreCompose.includes("name: ${TESTAGRAM_NETWORK:-testagram-platform}") || !dataCentreCompose.includes("external: true")) fail.push("Data Centre media service must join the externally-created Backend platform network");
 if (!dataCentreCompose.includes("networks: [platform]")) fail.push("Data Centre media service must join the Backend-owned private platform network");
 if (!dataCentreCompose.includes('expose: ["8096"]')) fail.push("Data Centre media API must expose only the private container port, not publish it publicly");
 if (!backendCompose.includes("B2_S3_ACCESS_KEY_ID:") || !backendCompose.includes("B2_S3_SECRET_ACCESS_KEY:") ||
     !backendCompose.includes("CLOUDFLARE_R2_ACCESS_KEY_ID:") || !backendCompose.includes("CLOUDFLARE_R2_SECRET_ACCESS_KEY:")) {
   fail.push("Backend Compose must map ordinary-media B2/R2 replica credentials for the separately gated media replication capability");
 }
 if (!backendCompose.includes("MEDIA_REPLICATION_ENABLED:")) fail.push("Backend Compose must preserve the explicit three-provider replication feature gate");
 const backendReplicaGate = backendDeploy.indexOf('if [[ "$(read_env_value MEDIA_REPLICATION_ENABLED)" == "true" ]]; then');
 const backendReplicaElse = backendDeploy.indexOf('else\n  # Do not leave old provider credentials mounted in the Backend', backendReplicaGate);
 if (backendReplicaGate < 0 || backendReplicaElse < 0 ||
     !backendDeploy.slice(backendReplicaGate, backendReplicaElse).includes('write_env_value "$key" "$value"') ||
     !backendDeploy.slice(backendReplicaElse).includes('write_env_value "$key" ""')) {
   fail.push("Backend API B2/R2 replica credentials must be installed only behind MEDIA_REPLICATION_ENABLED and cleared when it is false");
 }
 const dataCentreMediaGate = 'if [[ "${DATA_CENTRE_MEDIA_ENABLED:-false}" == "true" ]]; then';
 if (!backendDeploy.includes(dataCentreMediaGate) ||
     !backendDeploy.includes('write_dc_env_value "$key" "$value"') ||
     !dataCentreCompose.includes("B2_S3_ACCESS_KEY_ID: ${B2_S3_ACCESS_KEY_ID:-}") ||
     !dataCentreCompose.includes("CLOUDFLARE_R2_ACCESS_KEY_ID: ${CLOUDFLARE_R2_ACCESS_KEY_ID:-}")) {
   fail.push("B2/R2 provider credentials must be isolated to the private Data Centre media service behind both Data Centre media gates");
 }
 // Optional identity evidence remains B2-only and Data Centre-owned.
 // Its private route, credentials and worker remain disabled in ordinary
 // deployments; if explicitly enabled later, it cannot use ordinary-media
 // MinIO/R2/B2 replication credentials.
 const dataCentreIdentityB2OnlyMigration = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/services/media/migrations/004_identity_evidence_b2_only.sql"), "utf8");
 const dataCentreIdentityPurgeMigration = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/services/media/migrations/005_identity_evidence_permanent_purge.sql"), "utf8");
 const dataCentreIdentityReverifyMigration = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/services/media/migrations/006_identity_evidence_legacy_reverify.sql"), "utf8");
 for (const [label, source, marker] of [
   ["Backend identity-evidence storage", identityEvidenceStorage, "s.identityEvidenceMedia != nil"],
   ["Backend identity-evidence storage", identityEvidenceStorage, "private Data Centre identity evidence service is not configured"],
   ["Backend identity-evidence storage", identityEvidenceStorage, "dedicated Backblaze B2 bucket"],
   ["Data Centre identity storage selector", dataCentreMediaServer, 'if namespace == "identity-evidence-private" { if !s.cfg.identityEnabled { return s3Store{}, s3Store{} }; return s.cfg.identityPrimary, s3Store{} }'],
   ["Data Centre identity metadata selector", dataCentreMediaServer, 'if namespace == "identity-evidence-private" { if !s.cfg.identityEnabled { return s3Store{}, s3Store{} }; return s.cfg.identityPrimary, s3Store{} }'],
   ["Data Centre permanent identity purge", dataCentreMediaServer, "deleteAllB2ObjectVersions(ctx, primary, key)"],
   ["Data Centre permanent identity purge", dataCentreMediaServer, "identity_evidence_purged_at=now()"],
   ["Data Centre B2-only migration", dataCentreIdentityB2OnlyMigration, "identity-evidence-private"],
   ["Data Centre B2-only migration", dataCentreIdentityB2OnlyMigration, "restore_primary"],
   ["Data Centre permanent-purge migration", dataCentreIdentityPurgeMigration, "identity_evidence_purged_at"],
   ["Data Centre legacy re-verification migration", dataCentreIdentityReverifyMigration, "queued B2-only verification after legacy identity replica retirement"],
 ]) {
   if (!source.includes(marker)) fail.push(`${label} missing B2-only identity boundary marker: ${marker}`);
 }
 if (!dataCentreCompose.includes("B2_S3_IDENTITY_EVIDENCE_PRIVATE_BUCKET: ${B2_S3_IDENTITY_EVIDENCE_PRIVATE_BUCKET:-}")) fail.push("Data Centre optional identity bucket setting must default to empty");
 if (!dataCentreCompose.includes("B2_S3_IDENTITY_EVIDENCE_ACCESS_KEY_ID: ${B2_S3_IDENTITY_EVIDENCE_ACCESS_KEY_ID:-}") ||
     !dataCentreCompose.includes("B2_S3_IDENTITY_EVIDENCE_SECRET_ACCESS_KEY: ${B2_S3_IDENTITY_EVIDENCE_SECRET_ACCESS_KEY:-}")) fail.push("Data Centre optional identity bucket credentials must default to empty");
 if (dataCentreCompose.includes("CLOUDFLARE_R2_IDENTITY_EVIDENCE_PRIVATE_BUCKET") ||
     backendCompose.includes("CLOUDFLARE_R2_IDENTITY_EVIDENCE_PRIVATE_BUCKET") ||
     backendCompose.includes("B2_S3_IDENTITY_EVIDENCE_PRIVATE_BUCKET")) fail.push("Identity evidence bucket configuration must not be mounted in Backend or R2; it belongs only to Data Centre B2");

 // The public Caddy edge and the private video origin must never share a
 // Docker network. Backend API and video share a dedicated internal network;
 // Caddy retains platform for the separately gated Federation deployment.
 const backendPostgresStart = backendCompose.indexOf("\n  postgres:\n");
 const backendPostgresEnd = backendCompose.indexOf("\n  control-plane:", backendPostgresStart);
 const backendPostgresService = backendPostgresStart >= 0 && backendPostgresEnd > backendPostgresStart
   ? backendCompose.slice(backendPostgresStart, backendPostgresEnd)
   : "";
 const backendCaddyStart = backendCompose.indexOf("\n  caddy:\n");
 const backendCaddyEnd = backendCompose.indexOf("\n  node-exporter:", backendCaddyStart);
 const backendCaddyService = backendCaddyStart >= 0 && backendCaddyEnd > backendCaddyStart
   ? backendCompose.slice(backendCaddyStart, backendCaddyEnd)
   : "";
 const backendAPIStart = backendCompose.indexOf("\n  api:\n");
 const backendAPIEnd = backendCompose.indexOf("\n  admin-console:", backendAPIStart);
 const backendAPIService = backendAPIStart >= 0 && backendAPIEnd > backendAPIStart
   ? backendCompose.slice(backendAPIStart, backendAPIEnd)
   : "";
 const dataCentreVideoStart = dataCentreCompose.indexOf("\n  video:\n");
 const dataCentreVideoEnd = dataCentreCompose.indexOf("\n  video-worker:", dataCentreVideoStart);
 const dataCentreVideoService = dataCentreVideoStart >= 0 && dataCentreVideoEnd > dataCentreVideoStart
   ? dataCentreCompose.slice(dataCentreVideoStart, dataCentreVideoEnd)
   : "";
 if (!backendCaddyService.includes("networks: [edge, control-plane, platform]") ||
     backendCaddyService.includes("video-private")) {
   fail.push("Caddy must retain Federation platform connectivity but must not join the dedicated video-private network");
 }
 if (!backendAPIService.includes("networks: [edge, data, monitoring, platform, egress, video-private]")) {
   fail.push("Backend API must join the dedicated video-private network while retaining its existing service networks");
 }
 if (!backendPostgresService.includes("video-private:\n        aliases: [postgres]")) {
   fail.push("Backend PostgreSQL must join video-private with its explicit postgres DNS alias so the isolated video service can reach the canonical database without joining platform");
 }
 if (!backendCompose.includes("video-private:\n    name: ${TESTAGRAM_VIDEO_NETWORK:-testagram-video-private}\n    internal: true")) {
   fail.push("Backend Compose must create the dedicated internal video-private network");
 }
 if (!dataCentreVideoService.includes("networks: [internal, egress, video-private]") ||
     dataCentreVideoService.includes("edge") || dataCentreVideoService.includes("platform") ||
     dataCentreVideoService.includes("\n    ports:") || dataCentreVideoService.includes("\n    expose:")) {
   fail.push("Data Centre video service must be private on internal/egress/video-private only, with no host-published port");
 }
 if (!dataCentreCompose.includes("video-private:\n    external: true\n    name: ${TESTAGRAM_VIDEO_NETWORK:-testagram-video-private}")) {
   fail.push("Data Centre video service must join the Backend-created external video-private network");
 }
 if (!backendDeploy.includes("write_dc_env_value TESTAGRAM_VIDEO_NETWORK")) {
   fail.push("Backend deployment must pass the dedicated video-private network name to the Data Centre overlay");
 }

// Verify the other service-to-service edges against both pinned producers and consumers.
// These are source-level contract guards; staging tests remain separate release gates.
const algorithmClient = readFileSync(resolve(lock.repositories.backend.checkoutPath, "internal/algorithmclient/client.go"), "utf8");
const algorithmOpenAPI = readFileSync(resolve(lock.repositories.algorithm.checkoutPath, "testagram-feed/api/openapi.yaml"), "utf8");
const algorithmRankTests = readFileSync(resolve(lock.repositories.backend.checkoutPath, "internal/algorithmclient/client_test.go"), "utf8");
for (const [label, source, marker] of [
  ["Backend Algorithm client", algorithmClient, "/v1/feed/rank"],
  ["Algorithm OpenAPI", algorithmOpenAPI, "/v1/feed/rank:"],
  ["Backend Algorithm client", algorithmClient, 'req.Header.Set("X-Testagram-API-Version", "1")'],
  ["Backend Algorithm client", algorithmClient, 'req.Header.Set("Authorization", "Bearer "+c.token)'],
  ["Backend Algorithm tests", algorithmRankTests, "/v1/feed/rank"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing agreed ranking contract marker: ${marker}`);
}
if (!algorithmClient.includes('req.Header.Set("X-Request-ID", newRequestID())') || !algorithmClient.includes("1200 * time.Millisecond") || !algorithmClient.includes("timeout > 5*time.Second")) fail.push("Backend Algorithm client must use request IDs and a bounded timeout");
if (!algorithmClient.includes("len(input.Candidates) > 200") || !algorithmClient.includes("input.Limit > 50")) {
  fail.push("Backend Algorithm client must enforce the 200-candidate / 50-result bounds");
}

const rankingPath = algorithmOpenAPI.indexOf("/v1/feed/rank:");
const rankingContract = rankingPath >= 0 ? algorithmOpenAPI.slice(rankingPath, rankingPath + 2400) : "";
if (!rankingContract.includes("required: [limit, feedMode, candidates]")) {
  fail.push("Algorithm OpenAPI must require feedMode for POST /v1/feed/rank");
}
if (!rankingContract.includes("enum: [for_you, following, media, discover]")) {
  fail.push("Algorithm OpenAPI feedMode enum must match the Backend-supported modes");
}
if (!algorithmClient.includes('case "for_you", "following", "media", "discover":')) {
  fail.push("Backend Algorithm client must validate exactly the feedMode enum published by the Algorithm contract");
}
const algorithmServer = readFileSync(resolve(lock.repositories.algorithm.checkoutPath, "testagram-feed/cmd/feed-api/main.go"), "utf8");
for (const [label, source, marker] of [
  ["Backend Algorithm topic client", algorithmClient, "/v1/topics/rank"],
  ["Algorithm topic OpenAPI", algorithmOpenAPI, "/v1/topics/rank:"],
  ["Algorithm topic provider", algorithmServer, 'HandleFunc("POST /v1/topics/rank"'],
  ["Backend Algorithm topic tests", algorithmRankTests, "TestRankTopicsSendsAuthenticatedBoundedContract"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing agreed topic-ranking contract marker: ${marker}`);
}
const topicRankingPath = algorithmOpenAPI.indexOf("/v1/topics/rank:");
const topicRankingContract = topicRankingPath >= 0 ? algorithmOpenAPI.slice(topicRankingPath, topicRankingPath + 2400) : "";
if (!topicRankingContract.includes("required: [limit, candidates]") || !topicRankingContract.includes("maxItems: 200")) {
  fail.push("Algorithm topic OpenAPI must bound Backend-authorized candidates and require a result limit");
}

// The Algorithm exposes only two authenticated ranking operations plus
// explicit liveness/readiness probes. Keep every method/path pair in sync.
const algorithmRouteParity = [
  { method: "GET", path: "/healthz", source: 'HandleFunc("GET /healthz"', spec: algorithmOpenAPI },
  { method: "GET", path: "/readyz", source: 'HandleFunc("GET /readyz"', spec: algorithmOpenAPI },
  { method: "POST", path: "/v1/feed/rank", source: 'HandleFunc("POST /v1/feed/rank"', spec: algorithmOpenAPI },
  { method: "POST", path: "/v1/topics/rank", source: 'HandleFunc("POST /v1/topics/rank"', spec: algorithmOpenAPI },
];
for (const route of algorithmRouteParity) {
  if (!algorithmServer.includes(route.source)) fail.push(`Algorithm provider route missing: ${route.method} ${route.path}`);
  if (!hasOpenAPIOperation(route.spec, route.path, route.method.toLowerCase())) fail.push(`Algorithm OpenAPI method/path missing: ${route.method} ${route.path}`);
}

const backendFederationClient = [
  readFileSync(resolve(lock.repositories.backend.checkoutPath, "internal/federationclient/client.go"), "utf8"),
  readFileSync(resolve(lock.repositories.backend.checkoutPath, "internal/federationclient/remote_subscription.go"), "utf8"),
].join("\n");
const federationServer = readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/httpapi/server.go"), "utf8");

const backendFederationProviderOpenAPI = readFileSync("contracts/internal/openapi/backend-federation-provider-v1.yaml", "utf8");
const backendFederationProviderRoutes = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/main.go"), "utf8");
const federationBackendClient = [
  readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/backend/client.go"), "utf8"),
  readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/backend/remote_subscription.go"), "utf8"),
].join("\n");
const backendFederationRouteParity = [
  ["GET", "/internal/v1/federation/readyz", "s.federationInternalReady"],
  ["GET", "/internal/v1/federation/actors/{handle}", "s.federationActorByHandle"],
  ["GET", "/internal/v1/federation/actors/by-id/{user_id}", "s.federationActorByID"],
  ["GET", "/internal/v1/federation/objects/{post_id}", "s.federationObject"],
  ["POST", "/internal/v1/federation/remote-follows", "s.federationRemoteFollow"],
  ["POST", "/internal/v1/federation/remote-follows/undo", "s.federationRemoteUnfollow"],
  ["POST", "/internal/v1/federation/subscriptions/verify", "s.verifyRemoteAuthorSubscription"],
];
for (const [method, path, handler] of backendFederationRouteParity) {
  if (!backendFederationProviderRoutes.includes(`mux.HandleFunc("${method} ${path}", ${handler})`)) fail.push(`Backend private Federation provider route missing: ${method} ${path}`);
  const start = backendFederationProviderOpenAPI.indexOf(`  ${path}:`);
  const next = backendFederationProviderOpenAPI.indexOf("\n  /", start + 1);
  const pathBlock = start < 0 ? "" : backendFederationProviderOpenAPI.slice(start, next < 0 ? backendFederationProviderOpenAPI.length : next);
  if (!hasOpenAPIOperation(backendFederationProviderOpenAPI, path, method.toLowerCase())) fail.push(`Backend private Federation OpenAPI missing method/path: ${method} ${path}`);
}
for (const marker of [
  '"/internal/v1/federation/readyz"',
  '"/internal/v1/federation/objects/"',
  '"/internal/v1/federation/remote-follows"',
  '"/internal/v1/federation/remote-follows/undo"',
  '"/internal/v1/federation/subscriptions/verify"',
]) {
  if (!federationBackendClient.includes(marker)) fail.push(`Federation-to-Backend client missing private provider API: ${marker}`);
}

const federationATProto = readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/httpapi/atproto_internal.go"), "utf8");
const federationRemoteObjects = readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/httpapi/remote_objects_internal.go"), "utf8");
const federationPrivateOpenAPI = readFileSync("contracts/upstream/federation/backend-private-v1.openapi.yaml", "utf8");
const federationPublicOpenAPI = readFileSync("contracts/upstream/federation/public-activitypub.openapi.yaml", "utf8");
const internalFederationOpenAPI = readFileSync("contracts/internal/openapi/federation-ingress-v1.yaml", "utf8");
const federationIngress = readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/httpapi/internal_activities.go"), "utf8");
const federationTests = readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/httpapi/internal_activities_test.go"), "utf8");
const federationRemoteSubscription = readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/httpapi/remote_subscriptions_internal.go"), "utf8");
const federationRemoteSubscriptionTests = readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/httpapi/remote_subscriptions_internal_test.go"), "utf8");

const federationBackendRemoteSubscriptionClient = readFileSync(resolve(lock.repositories.federation.checkoutPath, "internal/backend/remote_subscription.go"), "utf8");
const federationRemoteSubscriptionRoutes = [
  ["/internal/v1/remote-subscriptions/verify", "POST", "s.verifyRemoteSubscription"],
];
for (const [path, method, handler] of federationRemoteSubscriptionRoutes) {
  if (!federationServer.includes(`HandleFunc("${method} ${path}", ${handler})`)) fail.push(`Federation remote-subscription route missing: ${method} ${path}`);
  if (!hasOpenAPIOperation(federationPrivateOpenAPI, path, method.toLowerCase())) fail.push(`Federation private OpenAPI missing remote-subscription route: ${method} ${path}`);
}
if (!federationBackendRemoteSubscriptionClient.includes("/internal/v1/federation/subscriptions/verify")) fail.push("Federation callback client missing Backend remote-subscription verification route");
if (!backendFederationProviderOpenAPI.includes("/internal/v1/federation/subscriptions/verify:")) fail.push("Backend private OpenAPI missing Federation verification callback");

for (const [label, source, marker] of [
  ["Backend Federation client", backendFederationClient, "/internal/v1/activities"],
  ["Backend Federation client", backendFederationClient, 'req.Header.Set("Idempotency-Key", input.ActivityID)'],
  ["Federation server", federationServer, 'HandleFunc("POST /internal/v1/activities"'],
  ["Federation ingress", federationIngress, "validInternalBearer(r, ingressToken)"],
  ["Federation ingress", federationIngress, "EnqueueOutbox"],
  ["Federation ingress", federationIngress, "http.StatusAccepted"],
  ["Backend Federation client", backendFederationClient, '/internal/v1/atproto/feed'],
  ["Federation server", federationServer, 'HandleFunc("POST /internal/v1/atproto/feed"'],
  ["Backend Federation client", backendFederationClient, '/internal/v1/remote-objects'],
  ["Federation server", federationServer, 'HandleFunc("POST /internal/v1/remote-objects"'],
  ["Federation private provider OpenAPI", federationPrivateOpenAPI, "/internal/v1/activities:"],
  ["Federation private provider OpenAPI", federationPrivateOpenAPI, "/internal/v1/remote-objects:"],
  ["Federation private provider OpenAPI", federationPrivateOpenAPI, "/internal/v1/atproto/feed:"],
  ["Federation private provider OpenAPI", federationPrivateOpenAPI, "/internal/v1/remote-subscriptions/verify:"],
  ["API Control Plane Federation OpenAPI", internalFederationOpenAPI, "/internal/v1/remote-objects:"],
  ["API Control Plane Federation OpenAPI", internalFederationOpenAPI, "/internal/v1/activities:"],
  ["API Control Plane Federation OpenAPI", internalFederationOpenAPI, "/internal/v1/atproto/feed:"],
  ["API Control Plane Federation OpenAPI", internalFederationOpenAPI, "/internal/v1/remote-subscriptions/verify:"],
  ["Federation ATProto handler", federationATProto, "validInternalBearer(r, token)"],
  ["Federation ATProto handler", federationATProto, "http.MaxBytesReader(w, r.Body, 16<<10)"],
  ["Federation remote-object handler", federationRemoteObjects, "validInternalBearer(r, token)"],
  ["Federation remote-object handler", federationRemoteObjects, "http.MaxBytesReader(w, r.Body, 32<<10)"],
  ["Backend Federation remote-subscription client", backendFederationClient, '/internal/v1/remote-subscriptions/verify'],
  ["Federation remote-subscription route", federationServer, 'HandleFunc("POST /internal/v1/remote-subscriptions/verify"'],
  ["Federation remote-subscription handler", federationRemoteSubscription, "validInternalBearer(r, token)"],
  ["Federation remote-subscription handler", federationRemoteSubscription, "s.backend.VerifyRemoteSubscription"],
  ["Federation remote-subscription handler", federationRemoteSubscription, "resolveRemoteActivityPubActor"],
  ["Federation remote-subscription handler", federationRemoteSubscription, "s.atproto.AuthorFeedByDID"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing agreed durable-ingress contract marker: ${marker}`);
}
if (!backendFederationClient.includes('req.Header.Set("X-Testagram-API-Version", "1")') || !backendFederationClient.includes('req.Header.Set("X-Request-ID", requestID)') || !backendFederationClient.includes("Idempotency-Key")) fail.push("Backend Federation client must send version, request ID and idempotency identity");

// Every registered Federation HTTP endpoint must have a matching method/path
// in its corresponding OpenAPI document, including all public and private routes.
const federationRouteParity = [
  { method: "GET", path: "/healthz", source: 'HandleFunc("GET /healthz"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/readyz", source: 'HandleFunc("GET /readyz"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/.well-known/webfinger", source: 'HandleFunc("GET /.well-known/webfinger"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/.well-known/nodeinfo", source: 'HandleFunc("GET /.well-known/nodeinfo"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/nodeinfo/2.1", source: 'HandleFunc("GET /nodeinfo/2.1"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/users/{username}", source: 'HandleFunc("GET /users/{username}"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/users/{username}/outbox", source: 'HandleFunc("GET /users/{username}/outbox"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/users/{username}/followers", source: 'HandleFunc("GET /users/{username}/followers"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/objects/{post_id}", source: 'HandleFunc("GET /objects/{post_id}"', spec: federationPublicOpenAPI },
  { method: "POST", path: "/users/{username}/inbox", source: 'HandleFunc("POST /users/{username}/inbox"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/v1/atproto/actors/{handle}", source: 'HandleFunc("GET /v1/atproto/actors/{handle}"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/v1/atproto/actors/{handle}/feed", source: 'HandleFunc("GET /v1/atproto/actors/{handle}/feed"', spec: federationPublicOpenAPI },
  { method: "GET", path: "/internal/v1/worker-status", source: 'HandleFunc("GET /internal/v1/worker-status"', spec: federationPrivateOpenAPI },
  { method: "POST", path: "/internal/v1/activities", source: 'HandleFunc("POST /internal/v1/activities"', spec: federationPrivateOpenAPI },
  { method: "POST", path: "/internal/v1/atproto/feed", source: 'HandleFunc("POST /internal/v1/atproto/feed"', spec: federationPrivateOpenAPI },
  { method: "POST", path: "/internal/v1/remote-objects", source: 'HandleFunc("POST /internal/v1/remote-objects"', spec: federationPrivateOpenAPI },
  { method: "POST", path: "/internal/v1/remote-subscriptions/verify", source: 'HandleFunc("POST /internal/v1/remote-subscriptions/verify"', spec: federationPrivateOpenAPI },
];
for (const route of federationRouteParity) {
  if (!federationServer.includes(route.source)) fail.push(`Federation provider route missing: ${route.method} ${route.path}`);
  if (!hasOpenAPIOperation(route.spec, route.path, route.method.toLowerCase())) fail.push(`Federation OpenAPI method/path missing: ${route.method} ${route.path}`);
}
if (!federationPrivateOpenAPI.includes("federationServiceBearer") || !federationPrivateOpenAPI.includes("X-Testagram-API-Version")) fail.push("Federation private OpenAPI must document the dedicated service bearer and API version header");
if (!federationTests.includes("TestInternalActivityEndpointRejectsMissingServiceCredential") || !federationTests.includes("TestInternalActivityEndpointUsesDedicatedIngressCredential")) {
  fail.push("Federation ingress tests must prove missing and wrong-direction service credentials are rejected");
}
if (!federationRemoteSubscriptionTests.includes("TestResolveRemoteActivityPubActorRejectsUnsafeIdentitiesBeforeNetwork")) {
  fail.push("Federation remote-subscription actor-resolution safety regression test is missing");
}

// Staff lifecycle remains closed until the two-person approval ledger has a
// transactional executor. A single owner must not directly mutate staff
// permissions, roles, invitations or revocations from the Admin Console.
const backendAdminSecurity = readFileSync(resolve(lock.repositories.backend.checkoutPath, "admin-console/security.go"), "utf8");
const backendAdminMain = readFileSync(resolve(lock.repositories.backend.checkoutPath, "admin-console/main.go"), "utf8");
const backendStaffInvitation = readFileSync(resolve(lock.repositories.backend.checkoutPath, "admin-console/staff_invitation.go"), "utf8");
const backendStaffInvitationTests = readFileSync(resolve(lock.repositories.backend.checkoutPath, "admin-console/staff_invitation_integration_test.go"), "utf8");
const permissionStart = backendAdminSecurity.indexOf("func (a *app) handleSetStaffPermission");
const permissionEnd = backendAdminSecurity.indexOf("func (a *app) handleStaffList", permissionStart);
if (permissionStart < 0 || permissionEnd < 0) {
  fail.push("Backend Admin Console staff-permission handler is missing");
} else {
  const permissionHandler = backendAdminSecurity.slice(permissionStart, permissionEnd);
  if (!permissionHandler.includes("http.StatusNotImplemented") || !permissionHandler.includes("two-person approval executor")) {
    fail.push("Backend staff permission mutation must remain closed until the two-person executor is implemented");
  }
  for (const marker of ["native_staff_permission_overrides", "INSERT INTO", "UPDATE testagram_auth"]) {
    if (permissionHandler.includes(marker)) fail.push(`Backend staff permission handler contains an unsafe direct mutation: ${marker}`);
  }
}
if (!backendStaffInvitation.includes("required_approvals") ||
    !backendStaffInvitation.includes("Two different eligible owners must approve it before an email is sent.") ||
    !backendStaffInvitation.includes("exactly two distinct, currently eligible owner WebAuthn approvers are required") ||
    !backendStaffInvitation.includes("enqueueStaffInvitationMail") ||
    !backendStaffInvitation.includes("accepted_at IS NULL AND revoked_at IS NULL")) {
  fail.push("Backend staff invitations must be issued only after two independent eligible owner WebAuthn approvals and remain single-use");
}
if (!backendStaffInvitationTests.includes("TestNativeStaffInvitationLifecycleIntegration") ||
    !backendStaffInvitationTests.includes("no side effects are allowed before the second approval") ||
    !backendStaffInvitationTests.includes("replayed invitation status")) {
  fail.push("Backend staff invitation integration test must cover two-person approval, no premature mail, acceptance and replay rejection");
}
for (const [label, source, marker] of [
  ["Backend staff role change", backendAdminSecurity, 'http.StatusNotImplemented,map[string]string{"error":"Staff role changes require the two-person native staff approval workflow. No direct role mutation is permitted."}'],
  ["Backend staff revocation", backendAdminSecurity, 'http.StatusNotImplemented,map[string]string{"error":"Staff revocation requires the two-person native staff approval workflow. No direct role mutation is permitted."}'],
  ["Backend staff invitation route", backendAdminMain, 'mux.HandleFunc("POST /api/staff/invite", a.handleInvite)'],
  ["Backend staff invitation route", backendAdminMain, 'mux.HandleFunc("POST /api/staff/invitations/accept", a.handleAcceptStaffInvitation)'],
]) {
  if (!source.includes(marker)) fail.push(`${label} must remain closed until transactional two-person execution exists`);
}

// Verify the production Data Centre overlay joins Federation to private
// Backend networking. Public ActivityPub remains fail-closed at Caddy until
// the locked G3 protocol acceptance gate is independently passed.
const backendCaddyfile = readFileSync(resolve(lock.repositories.backend.checkoutPath, "deploy/self-hosted/Caddyfile"), "utf8");
for (const [label, source, marker] of [
  ["Data Centre Federation deployment", dataCentreCompose, "  federation-api:"],
  ["Data Centre Federation deployment", dataCentreCompose, "BACKEND_INTERNAL_URL: http://api:8082"],
  ["Data Centre Federation deployment", dataCentreCompose, 'expose: ["8081"]'],
  ["Data Centre Federation deployment", dataCentreCompose, "  platform:\n    external: true\n    name: ${TESTAGRAM_NETWORK:-testagram-platform}"],
  ["Data Centre Federation deployment", dataCentreCompose, "  edge:\n    external: true\n    name: ${TESTAGRAM_EDGE_NETWORK:-testagram-self-hosted_edge}"],
  ["Backend private API", backendCompose, 'INTERNAL_LISTEN_ADDR: ":8082"'],
  ["Backend Caddy deployment", backendCompose, "name: testagram-self-hosted"],
  ["Backend Caddy deployment", backendCompose, "networks: [edge, control-plane, platform]"],
  ["Backend Caddy Federation gate", backendCaddyfile, 'respond "Federation is disabled until locked G3 protocol acceptance passes." 503'],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing shared-network federation wiring: ${marker}`);
}

// Public ActivityPub discovery is deliberately disabled until G3 acceptance.
// Keep the protocol handlers and apex path matcher present, but require Caddy
// to return 503 rather than proxying unaccepted public federation traffic.
const federationCaddy = readFileSync(resolve(lock.repositories.backend.checkoutPath, "deploy/self-hosted/Caddyfile"), "utf8");
const flutterDomainSmoke = readFileSync(resolve(lock.repositories["flutter-client"].checkoutPath, ".github/workflows/domain-smoke.yml"), "utf8");
const cdnWrangler = readFileSync(resolve(lock.repositories.cdn.checkoutPath, "cloudflare/wrangler.toml"), "utf8");
const cdnRoutingWorkflow = readFileSync(resolve(lock.repositories.cdn.checkoutPath, ".github/workflows/restore-canonical-host-routing.yml"), "utf8");
for (const [label, source, marker] of [
  ["Federation public discovery", federationServer, 'HandleFunc("GET /.well-known/webfinger"'],
  ["Federation public discovery", federationServer, 'HandleFunc("GET /.well-known/nodeinfo"'],
  ["Federation public discovery", federationServer, 'HandleFunc("GET /nodeinfo/2.1"'],
  ["Backend Caddy apex routing", federationCaddy, "@activitypub path /.well-known/webfinger* /.well-known/nodeinfo* /nodeinfo/* /users/* /inbox /outbox /objects/*"],
  ["Backend Caddy apex fail-closed gate", federationCaddy, 'respond "Federation is disabled until locked G3 protocol acceptance passes." 503'],
  ["Backend Caddy ordinary web redirect", federationCaddy, "redir https://www.testagram.site{uri} 308"],
  ["Flutter production smoke", flutterDomainSmoke, "Flutter application shell"],
  ["CDN apex route", cdnWrangler, 'pattern = "testagram.site/*"'],
  ["CDN WebFinger route transfer", cdnRoutingWorkflow, "confirm_legacy_webfinger_route_transfer"],
  ["CDN WebFinger route transfer", cdnRoutingWorkflow, 'select(.pattern=="testagram.site/.well-known/webfinger*")'],
  ["CDN WebFinger route transfer", cdnRoutingWorkflow, 'steps.preflight.outputs.legacy_webfinger_route_id'],
  ["CDN WebFinger route transfer", cdnRoutingWorkflow, 'DELETE "$API/zones/$zone_id/workers/routes/$route_id"'],
  ["CDN WebFinger route rollback", cdnRoutingWorkflow, "Restore the exact legacy WebFinger route if apex verification fails"],
  ["CDN WebFinger route rollback", cdnRoutingWorkflow, 'POST "$API/zones/$zone_id/workers/routes"'],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing public Federation routing marker: ${marker}`);
}

// The public API ingress is a distinct Cloudflare Worker route, not the media CDN.
// Keep the edge token, trusted forwarding headers, Caddy gate, and route activation
// order identical across the Backend deployment artifacts.
const backendApiEdgeWorker = readFileSync(resolve(lock.repositories.backend.checkoutPath, "infra/cloudflare-api-gateway/src/index.mjs"), "utf8");
const backendApiEdgeTests = readFileSync(resolve(lock.repositories.backend.checkoutPath, "infra/cloudflare-api-gateway/test/index.test.mjs"), "utf8");
const backendApiEdgeWorkflow = readFileSync(resolve(lock.repositories.backend.checkoutPath, ".github/workflows/cloudflare-api-gateway.yml"), "utf8");
const backendApiEdgeWrangler = readFileSync(resolve(lock.repositories.backend.checkoutPath, "infra/cloudflare-api-gateway/wrangler.toml"), "utf8");
const backendApiEdgeDeployTest = readFileSync(resolve(lock.repositories.backend.checkoutPath, "tests/test_cloudflare_api_gateway_deployment_order.py"), "utf8");
const backendApiEdgeEnvExample = readFileSync(resolve(lock.repositories.backend.checkoutPath, "deploy/self-hosted/.env.example"), "utf8");
const backendDeployScript = readFileSync(resolve(lock.repositories.backend.checkoutPath, "scripts/start-instabox-deployment.sh"), "utf8");
for (const [label, source, marker] of [
  ["Backend API edge Worker", backendApiEdgeWorker, 'const EXPECTED_ORIGIN_HOST = "8443-agq4me2xgrgx5ge52ts437tqea.instabox.tech"'],
  ["Backend API edge Worker", backendApiEdgeWorker, 'headers.set("x-forwarded-host", API_HOST)'],
  ["Backend API edge Worker", backendApiEdgeWorker, 'headers.set("x-testagram-edge-token", edgeToken)'],
  ["Backend API edge Worker", backendApiEdgeWorker, 'headers.delete(name)'],
  ["Backend API edge tests", backendApiEdgeTests, "delegates API requests to the canonical CDN Worker with trusted edge headers"],
  ["Backend API edge tests", backendApiEdgeTests, "rejects an unsafe origin or malformed edge token before calling the canonical Worker"],
  ["Backend API edge tests", backendApiEdgeTests, "preserves canonical recovery markers, Retry-After, CORS and response bodies"],
  ["Backend API edge Worker", backendApiEdgeWorker, "CANONICAL_RECOVERY_EDGE"],
  ["Backend API edge Worker", backendApiEdgeWorker, "canonicalEdge.fetch"],
  ["Backend API edge config", backendApiEdgeWrangler, 'service = "testagram-cdn"'],
  ["Backend API edge deployment test", backendApiEdgeDeployTest, "test_worker_is_not_publicly_routed_by_wrangler_before_secret_install"],
  ["Backend API edge deployment test", backendApiEdgeDeployTest, "test_preflight_fails_closed_on_any_overlapping_route_owned_by_another_worker"],
  ["Backend API edge workflow", backendApiEdgeWorkflow, "confirm_production_deploy"],
  ["Backend API edge workflow", backendApiEdgeWorkflow, "wrangler@4 secret put EDGE_PROXY_SHARED_TOKEN"],
  ["Backend API edge workflow", backendApiEdgeWorkflow, "API edge secret installed before route attachment"],
  ["Backend API edge workflow", backendApiEdgeWorkflow, "Canonical API route was not verified after attachment"],
  ["Backend API edge workflow", backendApiEdgeWorkflow, "exactly one active testagram.site zone in the pinned Cloudflare account"],
  ["Backend API edge workflow", backendApiEdgeWorkflow, "partial or overlapping cutover"],
  ["Backend API edge config", backendApiEdgeWrangler, "workers_dev = false"],
  ["Backend API edge config", backendApiEdgeWrangler, 'APP_ORIGIN = "https://8443-agq4me2xgrgx5ge52ts437tqea.instabox.tech"'],
  ["Backend Caddy API edge", backendCaddyfile, "@api_edge {"],
  ["Backend Caddy API edge", backendCaddyfile, "header_up X-Forwarded-Host api.testagram.site"],
  ["Backend Caddy API edge", backendCaddyfile, "header X-Testagram-Edge-Token {$EDGE_PROXY_SHARED_TOKEN}"],
  ["Backend Caddy API edge", backendCaddyfile, "header_up -X-Testagram-Edge-Token"],
  ["Backend Caddy API edge", backendCaddyfile, "reverse_proxy api:8080"],
  ["Backend Compose API edge", backendCompose, "EDGE_PROXY_SHARED_TOKEN: ${EDGE_PROXY_SHARED_TOKEN:?Set EDGE_PROXY_SHARED_TOKEN in .env}"],
  ["Backend edge env template", backendApiEdgeEnvExample, "EDGE_PROXY_SHARED_TOKEN=REPLACE_WITH_A_SEPARATE_RANDOM_32_BYTE_EDGE_TOKEN"],
  ["Backend deployment token persistence", backendDeployScript, 'write_env_value EDGE_PROXY_SHARED_TOKEN "$EDGE_PROXY_SHARED_TOKEN"'],
  ["Backend deployment token forwarding", backendDeployScript, "EDGE_PROXY_SHARED_TOKEN:$edge_proxy_token"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing shared API edge contract marker: ${marker}`);
}
const legacyOrigin = "https://8080-agq4me2xgrgx5ge52ts437tqea.instabox.tech";
if (backendApiEdgeWorker.includes("8080-agq4me2xgrgx5ge52ts437tqea.instabox.tech")) fail.push("Backend API edge Worker must not target the retired 8080 origin");
if (backendApiEdgeWrangler.includes("8080-agq4me2xgrgx5ge52ts437tqea.instabox.tech")) fail.push("Backend API edge config must not target the retired 8080 origin");
if (!backendApiEdgeTests.includes(legacyOrigin)) fail.push("Backend API edge tests must reject the retired 8080 origin");
const edgeSecretInstallIndex = backendApiEdgeWorkflow.indexOf("wrangler@4 secret put EDGE_PROXY_SHARED_TOKEN");
const edgeRouteAttachIndex = backendApiEdgeWorkflow.indexOf('"$API/zones/$zone_id/workers/routes" -o "$RUNNER_TEMP/edge-route-created.json"');
if (edgeSecretInstallIndex < 0 || edgeRouteAttachIndex < 0 || edgeSecretInstallIndex >= edgeRouteAttachIndex) {
  fail.push("Backend API edge must install EDGE_PROXY_SHARED_TOKEN before creating the public api.testagram.site route");
}
if (backendApiEdgeWrangler.includes("routes =")) {
  fail.push("Backend API edge Wrangler config must not attach a public route before the shared secret is installed");
}

const cdnServer = readFileSync(resolve(lock.repositories.cdn.checkoutPath, "internal/edge/server.go"), "utf8");

const cdnTVServer = readFileSync(resolve(lock.repositories.cdn.checkoutPath, "internal/edge/tv.go"), "utf8");
const cdnOpenAPI = readFileSync("contracts/upstream/cdn/openapi.yaml", "utf8");
const cdnInternalHandler = cdnServer.slice(cdnServer.indexOf("func(s *Server)InternalHandler()"), cdnServer.indexOf("func(s *Server)health"));
const cdnPublicRoutes = [
  ["/healthz", "get", 'm.HandleFunc("/healthz",s.health)'],
  ["/route", "get", 'm.HandleFunc("/route",s.route)'],
  ["/api/cache/purge", "post", 'm.HandleFunc("/api/cache/purge",s.purge)'],
  ["/api/cache/purge", "delete", 'm.HandleFunc("/api/cache/purge",s.purge)'],
  ["/v1/", "get", 'm.HandleFunc("/v1/",s.asset)'],
  ["/v1/", "head", 'm.HandleFunc("/v1/",s.asset)'],
  ["/v1/tv/", "get", 'm.HandleFunc("/v1/tv/",s.tvAsset)'],
  ["/v1/media/url", "get", 'm.HandleFunc("/v1/media/url",s.mediaURL)'],
  ["/api/media/url", "get", 'm.HandleFunc("/api/media/url",s.mediaURL)'],
  ...["/media/", "/users/", "/profiles/", "/uploads/", "/avatars/", "/covers/", "/photos/", "/videos/"].flatMap((path) => [
    [path, "get", `m.HandleFunc("${path}",s.mediaAlias)`],
    [path, "head", `m.HandleFunc("${path}",s.mediaAlias)`],
  ]),
];
for (const [path, method, registration] of cdnPublicRoutes) {
  if (!cdnServer.includes(registration)) fail.push(`CDN public handler missing route registration: ${method.toUpperCase()} ${path}`);
  if (!hasOpenAPIOperation(cdnOpenAPI, path, method)) fail.push(`CDN OpenAPI missing method/path: ${method.toUpperCase()} ${path}`);
}
for (const [path, handler] of [["/readyz", "s.ready"], ["/metrics", "s.metrics"]]) {
  if (!cdnInternalHandler.includes(`m.HandleFunc("${path}",${handler})`)) fail.push(`CDN private listener missing route: GET ${path}`);
  if (!hasOpenAPIOperation(cdnOpenAPI, path, "get")) fail.push(`CDN OpenAPI missing private listener route: GET ${path}`);
}
for (const [label, source, marker] of [
  ["CDN OpenAPI", cdnOpenAPI, "PurgeBearer"],
  ["CDN purge handler", cdnServer, "s.cfg.PurgeToken"],
  ["CDN private delivery", cdnServer, '"private, no-store"'],
  ["CDN retired URL handler", cdnServer, "http.StatusGone"],
  ["CDN disabled TV handler", cdnTVServer, "http.StatusServiceUnavailable"],
  ["CDN private listener", cdnServer, "InternalHandler()"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing required API boundary marker: ${marker}`);
}

const cdnTests = readFileSync(resolve(lock.repositories.cdn.checkoutPath, "internal/edge/server_test.go"), "utf8");
for (const [label, source, marker] of [
  ["CDN server", cdnServer, 'strings.TrimSpace(s.cfg.OriginAuthToken)==""'],
  ["CDN server", cdnServer, '"X-Testagram-Viewer-Authorization"'],
  ["CDN server", cdnServer, '"X-Testagram-Origin-Auth"'],
  ["CDN server", cdnServer, '"private, no-store"'],
  ["CDN server", cdnServer, '"X-Testagram-Visibility"'],
  ["CDN tests", cdnTests, "TestPrivateAuthorizationDenialCannotFailOverToAnotherOrigin"],
  ["CDN tests", cdnTests, "TestReadyRequiresOriginServiceCredential"],
  ["CDN tests", cdnTests, "TestViewerAuthorizationIsNotForwardedAcrossOriginRedirect"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing fail-closed media authorization marker: ${marker}`);
}

// The Backend public/private CDN origin branch is now present on the pinned mainline.
// Keep its authorization and method-correct signing path coupled to the CDN contract.
const backendMediaAssertion = readFileSync(resolve(lock.repositories.backend.checkoutPath, "internal/mediaassertion/assertion.go"), "utf8");
for (const marker of [
  'issuer="testagram-backend"',
  'audience="testagram-cdn"',
  "DefaultTTL=2*time.Minute",
  "maxTTL=5*time.Minute",
  "hmac.Equal",
  "m[1]!=owner",
]) {
  if (!backendMediaAssertion.includes(marker)) fail.push(`Backend CDN viewer assertion missing audience/owner/expiry binding: ${marker}`);
}
const backendMediaOrigin = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/media.go"), "utf8");
const backendMediaOriginTests = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/media_cdn_origin_test.go"), "utf8");
for (const [label, source, marker] of [
  ["Backend CDN origin", backendMediaOrigin, "func (s *service) mediaCDNOrigin"],
  ["Backend CDN origin", backendMediaOrigin, 'r.Header.Get("X-Testagram-Origin-Auth")'],
  ["Backend CDN origin", backendMediaOrigin, 'assetStatus != "ready"'],
  ["Backend CDN origin", backendMediaOrigin, 'else if visibility != "public"'],
  ["Backend CDN origin", backendMediaOrigin, "VerifyForKey"],
  ["Backend CDN origin", backendMediaOrigin, "PresignObjectHead"],
  ["Backend CDN origin", backendMediaOrigin, "PresignObjectGet"],
  ["Backend CDN origin", backendMediaOrigin, "writeCDNOriginResponse"],
  ["Backend CDN origin tests", backendMediaOriginTests, "TestCDNOriginRequestForwardsRangeValidators"],
  ["Backend CDN origin tests", backendMediaOriginTests, "TestWriteCDNOriginResponseHEADHasHeadersButNoBody"],
  ["Backend CDN origin tests", backendMediaOriginTests, "TestWriteCDNOriginResponsePublicUsesSharedCachePolicy"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing canonical public/private origin marker: ${marker}`);
}

// Verify the Backend's canonical CDN origin is paired with the Go edge's
// viewer-assertion relay, method-correct HEAD signing and private cache bypass.
const backendRouter = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/main.go"), "utf8");
const backendMedia = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/media.go"), "utf8");
const backendOriginTests = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/media_cdn_origin_test.go"), "utf8");
for (const [label, source, marker] of [
  ["Backend router", backendRouter, 'HandleFunc("GET /internal/cdn/v1/{key...}", s.mediaCDNOrigin)'],
  ["Backend router", backendRouter, 'HandleFunc("HEAD /internal/cdn/v1/{key...}", s.mediaCDNOrigin)'],
  ["Backend CDN origin", backendMedia, 'r.Header.Get("X-Testagram-Origin-Auth")'],
  ["Backend CDN origin", backendMedia, "VerifyForKey"],
  ["Backend CDN origin", backendMedia, 'else if visibility != "public"'],
  ["Backend CDN origin", backendMedia, "s.dataCentreMedia.HeadURL"],
  ["Backend CDN origin", backendMedia, "s.virtualStorage.HeadURL"],
  ["Backend CDN origin", backendMedia, "s.media.PresignObjectHead"],
  ["Backend CDN origin", backendMedia, "writeCDNOriginResponse"],
  ["Backend CDN origin tests", backendOriginTests, "TestWriteCDNOriginResponseHEADHasHeadersButNoBody"],
  ["Backend CDN origin tests", backendOriginTests, "TestCDNOriginRequestForwardsRangeValidators"],
  ["Backend CDN origin tests", backendOriginTests, "TestWriteCDNOriginResponsePublicUsesSharedCachePolicy"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing CDN origin contract marker: ${marker}`);
}

// The active Backend overlay must carry the optional private Data Centre media
// profile, with a separate database and no public host port.
const dataCentreOverlay = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "backend/docker-compose.yml"), "utf8");
const dataCentreMediaProvisioner = readFileSync(resolve(lock.repositories["data-centre"].checkoutPath, "scripts/provision-media-database.sh"), "utf8");
for (const marker of [
  "media-migrate:",
  "media:",
  "MEDIA_DATABASE_URL",
  "MEDIA_DATABASE_NAME",
  "MEDIA_INTERNAL_TOKEN: ${FRESH_DATA_CENTRE_INTERNAL_TOKEN:-}",
  "B2_S3_BUCKET",
  "CLOUDFLARE_R2_BUCKET",
  'expose: ["8096"]',
  "networks: [platform]",
  "http://127.0.0.1:8096/readyz",
]) {
  if (!dataCentreOverlay.includes(marker)) fail.push(`Data Centre active overlay missing private media lifecycle contract: ${marker}`);
}
if (/^\\s+ports:\\s*\\n\\s+- ["']?8096:/m.test(dataCentreOverlay)) {
  fail.push("Data Centre media service must not publish port 8096 to the host");
}

if (!dataCentreOverlay.includes("../scripts/provision-media-database.sh:/scripts/provision-media-database.sh:ro") || !dataCentreOverlay.includes("entrypoint: [\"/bin/sh\", \"/scripts/provision-media-database.sh\"]")) {
  fail.push("Data Centre media profile must run its dedicated database provisioner");
}
if (!dataCentreMediaProvisioner.includes("CREATE DATABASE") || !dataCentreMediaProvisioner.includes("MEDIA_DATABASE_URL") || !dataCentreMediaProvisioner.includes("NOSUPERUSER NOCREATEDB NOCREATEROLE")) {
  fail.push("Data Centre media database provisioner must create a separate database and restricted runtime role");
}


const flutterNativeAuth = readFileSync(resolve(lock.repositories["flutter-client"].checkoutPath, "lib/core/auth/native_auth_client.dart"), "utf8");
const flutterBackendApi = readFileSync(resolve(lock.repositories["flutter-client"].checkoutPath, "lib/core/backend_api.dart"), "utf8");
const flutterSafetyTests = readFileSync(resolve(lock.repositories["flutter-client"].checkoutPath, "test/profile_safety_api_test.dart"), "utf8");
const backendRouteInventory = JSON.parse(readFileSync("contracts/route-inventory/backend-public-routes.json", "utf8"));
const normalizeClientPath = (path) => path.replace(/\$\{[^}]+\}/g, '{}').replace(/\{[^}]+\}/g, '{}').replace(/\$[A-Za-z_][A-Za-z0-9_]*/g, '{}');
function matchingClosingParen(source, openIndex) {
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let index = openIndex; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (char === "\\") { escaped = true; continue; }
      if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"') { quote = char; continue; }
    if (char === "(") depth += 1;
    else if (char === ")" && --depth === 0) return index;
  }
  return -1;
}

function extractFlutterBackendOperations(source) {
  const operations = new Set();
  const callNames = ["_request", "_requestList", "http.Request", "http.MultipartRequest",
    "_client.get", "_client.post", "_client.put", "_client.delete"];
  const resolveMarker = "baseUri.resolve(";
  for (let index = 0; index < source.length; index += 1) {
    if (!source.startsWith(resolveMarker, index)) continue;
    const openIndex = index + resolveMarker.length - 1;
    const closeIndex = matchingClosingParen(source, openIndex);
    if (closeIndex < 0) continue;
    const expression = source.slice(openIndex + 1, closeIndex);
    const paths = [...expression.matchAll(/['"]([^'"]*\/api\/[^'"]*)['"]/g)].map((match) => match[1]);
    if (paths.length === 0) continue;

    let parent = null;
    for (const name of callNames) {
      let searchFrom = 0;
      while (true) {
        const callIndex = source.indexOf(name + "(", searchFrom);
        if (callIndex < 0 || callIndex > index) break;
        const callOpen = callIndex + name.length;
        const callClose = matchingClosingParen(source, callOpen);
        if (callClose > index && (!parent || callClose < parent.close)) {
          parent = { name, open: callOpen, close: callClose };
        }
        searchFrom = callIndex + 1;
      }
    }

    let method = null;
    if (parent) {
      const args = source.slice(parent.open + 1, parent.close);
      const methodMatch = args.match(/^\s*['"](GET|POST|PUT|DELETE|PATCH|HEAD)['"]/);
      if (methodMatch) method = methodMatch[1];
      else if (parent.name === "_requestList" || parent.name === "_client.get") method = "GET";
      else if (parent.name === "_client.post") method = "POST";
      else if (parent.name === "_client.put") method = "PUT";
      else if (parent.name === "_client.delete") method = "DELETE";
    }

    if (!method) {
      const context = source.slice(Math.max(0, index - 180), Math.min(source.length, closeIndex + 180));
      if (context.includes("videoManifestUri")) method = "GET";
      const declaration = source.slice(Math.max(0, index - 80), index).match(/final\s+(\w+)\s*=\s*$/);
      if (declaration && declaration[1] === "uri") {
        const tail = source.slice(closeIndex, Math.min(source.length, closeIndex + 2500));
        const use = tail.match(/_request\(\s*['"](GET|POST|PUT|DELETE)['"]\s*,\s*uri\b/);
        if (use) method = use[1];
      }
    }

    if (method) {
      for (const path of paths) operations.add(method + " " + normalizeClientPath(path));
    }
    index = closeIndex;
  }
  return [...operations].sort();
}
const contractedBackendOperations = new Set(backendRouteInventory.routes.filter((route) => route.status === 'contracted').map((route) => route.method.toUpperCase() + ' ' + normalizeClientPath(route.path)));
const flutterBackendOperations = extractFlutterBackendOperations(flutterBackendApi);
const uncontractedFlutterOperations = flutterBackendOperations.filter((operation) => !contractedBackendOperations.has(operation));
if (uncontractedFlutterOperations.length) fail.push("Flutter calls Backend operations that are not public-contract approved: " + uncontractedFlutterOperations.join(", "));
if (!flutterSafetyTests.includes("blocks and unblocks through the authenticated Backend routes")) fail.push("Flutter block/unblock API tests are missing");
if (!flutterBackendApi.includes("Future<Map<String, dynamic>> blockUser(") || !flutterBackendApi.includes("Future<Map<String, dynamic>> unblockUser(")) fail.push("Flutter profile safety methods must match the approved Backend block routes");
for (const [label, source, marker] of [
  ["Flutter native auth", flutterNativeAuth, "FlutterSecureStorage"],
  ["Flutter native auth", flutterNativeAuth, "_refreshKey"],
  ["Flutter native auth", flutterNativeAuth, "_accessToken"],
  ["Flutter native auth", flutterNativeAuth, "_post('refresh'"],
  ["Flutter Backend API", flutterBackendApi, "'Authorization': 'Bearer $token'"],
  ["Flutter private media", flutterBackendApi, "Bearer v1."],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing native-session/media contract marker: ${marker}`);
}

const publicSpec = readFileSync("contracts/openapi/testagram-v1.yaml", "utf8");
if (/^  \/internal\//m.test(publicSpec) || publicSpec.includes("/api/cache/purge")) {
  fail.push("Private service or operator-only route leaked into public Backend OpenAPI");
}

for (const operation of flutterBackendOperations) {
  const separator = operation.indexOf(" ");
  const method = operation.slice(0, separator).toLowerCase();
  const path = operation.slice(separator + 1);
  if (!hasOpenAPIOperation(publicSpec, path, method)) {
    fail.push(`Flutter Backend call is missing from public OpenAPI: ${operation}`);
  }
}

const backendPublicRouteSource = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/main.go"), "utf8");
const backendBounceIngressSource = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/mail_bounce_http.go"), "utf8");
const normalizeBackendRoute = (value) => value.replace(/\{([^}]+)\}/g, (_match, name) => name.endsWith("...") ? "{...}" : "{}");
const backendRegisteredPublicRoutes = new Set(
  [...backendPublicRouteSource.matchAll(/HandleFunc\("([A-Z]+) ([^"]+)"/g)]
    .map((match) => `${match[1]} ${normalizeBackendRoute(match[2])}`),
);

for (const route of backendRouteInventory.routes.filter((item) => item.status === "contracted")) {
  const operation = route.method.toUpperCase() + " " + normalizeBackendRoute(route.path);
  if (!backendRegisteredPublicRoutes.has(operation)) {
    fail.push(`Contracted Backend route is missing from the canonical ServeMux: ${operation}`);
  }
  if (!hasOpenAPIOperation(publicSpec, route.path, route.method.toLowerCase())) {
    fail.push(`Contracted Backend route is missing from public OpenAPI: ${operation}`);
  }
}

for (const route of backendRouteInventory.routes.filter((item) => item.status === "registered-only")) {
  const operation = route.method.toUpperCase() + " " + normalizeBackendRoute(route.path);
  let registered = backendRegisteredPublicRoutes.has(operation);
  // Bounce ingress is registered through a named constant to keep the private
  // path centralized; verify both the ServeMux use and constant definition.
  if (!registered && route.method.toUpperCase() === "POST" && route.path === "/internal/mail/bounce") {
    registered = backendPublicRouteSource.includes('HandleFunc("POST "+nativeBounceIngressPath') &&
      backendBounceIngressSource.includes('const nativeBounceIngressPath = "/internal/mail/bounce"');
  }
  if (!registered) fail.push(`Registered-only Backend route is missing from its provider registration: ${operation}`);
  if (hasOpenAPIOperation(publicSpec, route.path, route.method.toLowerCase())) {
    fail.push(`Registered-only or private Backend route leaked into public OpenAPI: ${operation}`);
  }
}

const backendSocialCapabilities = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/capability_social.go"), "utf8");
const backendSocialProfiles = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/social_profile.go"), "utf8");
const backendWalletMpesa = readFileSync(resolve(lock.repositories.backend.checkoutPath, "cmd/api/wallet_mpesa.go"), "utf8");
const flutterDeepLinks = readFileSync(resolve(lock.repositories["flutter-client"].checkoutPath, "lib/core/testagram_deep_link.dart"), "utf8");
const flutterMainShell = readFileSync(resolve(lock.repositories["flutter-client"].checkoutPath, "lib/app/main_shell.dart"), "utf8");
const flutterProfileScreen = readFileSync(resolve(lock.repositories["flutter-client"].checkoutPath, "lib/features/profile/profile_screen.dart"), "utf8");
const flutterWalletScreen = readFileSync(resolve(lock.repositories["flutter-client"].checkoutPath, "lib/features/wallet/wallet_screen.dart"), "utf8");
const flutterTopUpStore = readFileSync(resolve(lock.repositories["flutter-client"].checkoutPath, "lib/features/wallet/topup_attempt_store.dart"), "utf8");
const profileWalletContract = readFileSync("docs/integration/wallet-profile-contract.md", "utf8");

for (const [label, source, marker] of [
  ["Backend social capability", backendSocialCapabilities, "testagram.social.profile.resolve"],
  ["Backend profile resolver", backendSocialProfiles, "validSocialUsername"],
  ["Backend profile resolver", backendSocialProfiles, "discoverable_by_username"],
  ["Backend profile resolver", backendSocialProfiles, "NOT EXISTS("],
  ["Backend profile resolver", backendSocialProfiles, "socialProfileReadFor"],
  ["Backend profile resolver", backendSocialProfiles, "PROFILE_NOT_FOUND"],
  ["Flutter profile resolver", flutterBackendApi, "testagram.social.profile.resolve"],
  ["Flutter profile resolver", flutterBackendApi, "resolveProfileUsername"],
  ["Flutter profile safety UI", flutterProfileScreen, "_blockProfileAccount"],
  ["Flutter profile safety UI", flutterProfileScreen, "widget.api.blockUser"],
  ["Flutter deep links", flutterDeepLinks, "testagram.site"],
  ["Flutter deep links", flutterDeepLinks, "uri.hasQuery"],
  ["Flutter deep links", flutterDeepLinks, "uri.hasFragment"],
  ["Flutter deep links", flutterMainShell, "initialDeepLink"],
  ["Flutter deep links", flutterMainShell, "resolveProfileUsername"],
  ["Backend M-Pesa idempotency", backendWalletMpesa, "mpesaTopupRequestMatches"],
  ["Backend M-Pesa idempotency", backendWalletMpesa, "IDEMPOTENCY_CONFLICT"],
  ["Backend M-Pesa idempotency", backendWalletMpesa, "TOPUP_RECONCILIATION_PENDING"],
  ["Backend M-Pesa idempotency", backendWalletMpesa, "idempotency_key"],
  ["Flutter M-Pesa persistence", flutterTopUpStore, "FlutterSecureStorage"],
  ["Flutter M-Pesa persistence", flutterTopUpStore, "idempotency_key"],
  ["Flutter M-Pesa recovery", flutterBackendApi, "getMpesaTopUpAttemptStatus"],
  ["Flutter M-Pesa recovery", flutterWalletScreen, "_topUpAttemptStore.save(attempt)"],
  ["Flutter M-Pesa recovery", flutterWalletScreen, "getMpesaTopUpAttemptStatus"],
  ["Profile/wallet product contract", profileWalletContract, "## Deep-link contract"],
  ["Profile/wallet product contract", profileWalletContract, "## Wallet retry and settlement safety"],
]) {
  if (!source.includes(marker)) fail.push(`${label} missing cross-repository acceptance marker: ${marker}`);
}
const persistedAttemptAt = flutterWalletScreen.indexOf("_topUpAttemptStore.save(attempt)");
const firstTopUpRequestAt = flutterWalletScreen.indexOf("requestMpesaTopUp(");
if (persistedAttemptAt < 0 || firstTopUpRequestAt < 0 || persistedAttemptAt > firstTopUpRequestAt) {
  fail.push("Flutter must persist the M-Pesa idempotency key before dispatching the first top-up request");
}
if (flutterDeepLinks.includes("transfer") || flutterDeepLinks.includes("topup")) {
  fail.push("Wallet deep-link parser must not accept payment or transfer destinations");
}

if (fail.length) {
  console.error(fail.map((item) => `- ${item}`).join("\n"));
  process.exit(1);
}
console.log("Cross-repository contract audit passed: six immutable source pins, snapshots, all six runtime edges, native user-token propagation, private credentials and public/private boundaries verified.");
