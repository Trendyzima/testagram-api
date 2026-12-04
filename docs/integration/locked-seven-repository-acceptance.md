# Locked seven-repository end-to-end acceptance

**Status: LOCKED — acceptance criteria are stable; execution is not yet accepted.**  
**Locked on:** 2026-11-23  
**Tracking issue:** https://github.com/Trendyzima/testagram-api/issues/96  
**Control plane:** `Trendyzima/testagram-api` (contract/build-time only; not a runtime service)

This document freezes the release gates and evidence standard for Testagram's seven repositories. It does not authorize production deployment, DNS changes, secret rotation, database migrations, provider writes, account registration, or feature-flag activation.

## 1. Seven-repository topology

There are **six runtime repositories plus one contract-governance repository**:

| Repository | Sole responsibility | Runtime boundary |
|---|---|---|
| `Trendyzima/testagram-flutter-client-` | Flutter web/mobile UI and native session client | Public HTTPS Backend API and canonical CDN URLs only |
| `Trendyzima/Testagram-backend-` | Canonical identity, sessions, PostgreSQL product data, authorization, API and orchestration | Public client ingress; private Algorithm, Federation, Data Centre and trusted CDN origin |
| `Trendyzima/Testagram-data-centre-` | Private infrastructure, storage/media lifecycle, replicas, node operations and backup | Private platform/media network and object providers |
| `Trendyzima/the-algorithm` | Stateless ranking of bounded Backend-authorized candidate IDs | Private Backend ranking request only |
| `Trendyzima/federated-content` | ActivityPub/AT Protocol adapters and protocol state | Private Backend contracts and explicitly enabled remote peers |
| `Trendyzima/cdn-` | Go media delivery, cache, ranges, HLS transport and trusted origin relay | Public media ingress and authenticated Backend origin |
| `testagram-api` | OpenAPI, internal contracts, schemas, SDKs, route inventory, source pins and compatibility CI | Build/contract/release governance only; never a runtime hop |

**2026-11-30 source reconciliation:** the accepted baseline includes Backend PRs #661/#662/#663, Data Centre PRs #148/#149/#150 and CDN PR #146. Data Centre PR #149 passed the isolated encrypted-archive restore drill, per-file video checksum verification, Android and Go CI; PR #150 passed Android, Go and isolated restore CI before merge. Current Data Centre mainline also includes HLS playlist/MPEG-TS media MIME support and the realtime call-ended delivery ordering fix; the latter's worker source/test are included in the refreshed sparse checkout. Backend PR #663 and Federation PR #61 align the actual worker and public-origin contracts. The Backend public-route inventory is pinned to the same Backend mainline SHA and audits the registered public/private route surface against the exact source pin; the current contract includes public creator-channel detail, subscription state, subscribe/unsubscribe and poster delivery. The route audit count is recorded by CI rather than inferred here. These pins describe source only; provider writes, production DNS/cutover, Gmail receipt, live WebAuthn hardware and deployed service revisions remain separate acceptance evidence.
Federation PR #61 is merged at `02bec1f53f7202893d8bd32246f0537118e24026`; its public OpenAPI origin now matches the canonical `https://testagram.site` identity host, and its documentation matches the actual Backend-push/Federation-durable-queue architecture. G3 public routing and worker activation remain disabled pending independent staging acceptance.
The 2026-11-30 feed-contract CI correction is included in Algorithm main at `f00a303e4d86c2d96b6756e5fe6db40984b83370`; PR #37 is merged. The six-runtime lock and seven-organ registry now reference this exact commit. This is source provenance only, not evidence of a deployed ranker.

Backend + PostgreSQL remain the sole authority for Testagram users, sessions, canonical product records, media ownership, visibility, moderation, quota, retention and deletion. Data Centre owns storage mechanics, not product authorization. CDN transports bytes, not access decisions. Algorithm orders candidates, not product records. Federation owns protocol state, not local identity or canonical posts.

**Project boundary:** Testagram-only branding and architecture. Do not add Supabase or XClone as runtime components, dependencies, products, repositories or branding. Historical material must be clearly isolated as historical and must never be a live runtime fallback.


**2026-11-30 creator-video route integration:** Backend mainline is `cfd07ad945126afd9a8fcb84c8461c9554469b3d` after merged PRs #679 and #681. The public route inventory and OpenAPI cover channel detail, subscription state, subscribe/unsubscribe, feed and poster delivery. Data Centre mainline is `1cfabdb7342cc2e0989900b924546a99f3bbb89b` after merged PRs #156 and #158; Go race tests, vet/build, Android, encrypted restore and private video runtime smoke passed, and the realtime Worker now rejects non-canonical base64url ticket encodings. Flutter mainline is `6a483a29d0b4c9a5b8307b52f3f25f63ea4f505c`; it includes public channel detail, channel-scoped playback, subscription-state hydration, Subscribe/Unsubscribe controls on the channel page and immediate subscriber-count reconciliation. Analysis and all unit/widget tests passed; latest Android/iOS QA build checks remain in progress. No production video-media flag, B2/R2 provider acceptance or CDN cutover is implied.



**2026-12-01 post-merge source baseline:** Backend `5c6ae3d48553a5628333d16e9f46d881aa6e95af`, Data Centre `da224def84e39fe72ec5ed557b01c1cef6c2772c`, Flutter `0dd2a22ba4c0a9cc7fdd179f7d083899f57f35b5` includes merged PR #197, which extends the negative native-mail client boundary guard to reject the retired `TESTAGRAM_MAIL_FROM` sender override., CDN `0e19f8701e86bd4bcd1c9676400e8bcb97a26ce0`, Federation `a4a8bb8c4c715fa02029d7ed85accfefef05236f`, and Algorithm `f00a303e4d86c2d96b6756e5fe6db40984b83370`. These are the exact observed `main` commits of all six runtime repositories after Backend PR #690 merged. Backend PR #686 serializes deployment and mail diagnostics; PR #687 retires Mailjet runtime terminology and stale sender overrides, and corrects the native-mail policy guard. Its pull-request CI and post-merge format/race/static/build checks passed. Flutter PR #196 adds Android-only isolated signup and authenticated publishing acceptance workflows; CI passed, while real staging signup, Gmail delivery and device acceptance remain separate evidence. Data Centre, CDN, Federation and Algorithm pins are unchanged from the preceding source reconciliation. Every declared source path must still be checked against the exact recursive Git tree; these source pins are not proof of production deployment, live email delivery, real-device push, media-provider acceptance or external Federation interoperability. API contract PR #228 remains merged at `17a23ac311c6e9be6b865bb2a4da3a0b5028fbbd`; API contract PR #234 is merged at `422321d8bb66205a0ff5adadde8089a452c292fd`, adding follow-request, private-avatar and TV-health contracts and an allowlist for intentionally non-client routes.

The CDN ownership documentation reconciliation is merged as CDN PR #150 (`0e19f8701e86bd4bcd1c9676400e8bcb97a26ce0`). It corrects the stale R2-worker description and explicitly distinguishes the intended Cloudflare gateway → Go CDN path from the currently observed legacy R2 deployment. This documentation merge does not itself change production routing or claim the media acceptance gate has passed.


**2026-12-02 seven-repository reconciliation:** observed mainline SHAs are Flutter `0dd2a22ba4c0a9cc7fdd179f7d083899f57f35b5`, Backend `3f1ed2b744a825f1040667d8600f273610916d23`, Data Centre `da224def84e39fe72ec5ed557b01c1cef6c2772c`, CDN `0e19f8701e86bd4bcd1c9676400e8bcb97a26ce0`, Federation `a4a8bb8c4c715fa02029d7ed85accfefef05236f`, and Algorithm `f00a303e4d86c2d96b6756e5fe6db40984b83370`. All six recorded source-path manifests were checked against their exact recursive Git trees; zero declared paths are missing. Backend source pin and route-inventory sourceRef are synchronized in the pending Testagram API PR. Backend PR #697 is merged at 3f1ed2b744a825f1040667d8600f273610916d23 with the unified architecture correction, removal of the retired external moderation vendor, write-rate-limit fail-closed hardening, native prepublication moderation routes and cross-service platform-client tests; full Backend CI and security checks pass. Data Centre PR #159 requires API version 1 on private platform writes and updates its provider OpenAPI, regression tests and end-to-end smoke client; the first smoke run exposed the missing version header and the corrected head is rerunning. CDN PR #151 improves production monitor diagnostics; its CI and capacity checks pass. The latest production media monitor (run `46769583994`, 2026-12-01) failed its public-host contract gate; canonical Go CDN cutover is not accepted. Federation PR #66 aligns provider OpenAPI with existing authenticated dead-letter recovery; CI passes. Algorithm PR #38 verifies ranker responses do not leak feature vectors or remote actor identities; CI passes. Flutter PRs #198 and #199 both pass CI. Testagram API PR #237 synchronizes the Backend source pin, route inventory, seven-organ bridge registry and this acceptance baseline; contract CI passes. Backend InstaBox workflow input validation passed but its actual deploy job was validation-only; no production deployment occurred. These are source/CI observations, not production acceptance.

## 2. Immutable baseline

The six runtime source pins are recorded in `contracts/sources.lock.json`; all declared source paths were checked against their immutable Git trees. This revision refreshes the baseline to the exact observed mainline commits of all six runtime repositories. The API control-plane repository is intentionally not self-pinned; its `main` branch is authoritative for governance artifacts. The merged source policy now explicitly makes ordinary signup and sessions independent of identity evidence and review. These pins are immutable source references; unmerged feature PRs are excluded until merged. The native self-service signup release and Flutter web release gates are merged; trending words and momentum-aware topic discovery are merged into the API Control Plane. The current pins are source baselines, not deployment attestations. This is an integration-review source baseline, not a deployment attestation. A migration present in a pinned source tree is source evidence, not proof that production has applied it.

| Repository | Baseline commit |
|---|---|
| Flutter | `0dd2a22ba4c0a9cc7fdd179f7d083899f57f35b5` (2026-12-01 current mainline; includes Android-only isolated signup and authenticated publishing acceptance workflows from PR #196, alongside the existing native auth, media, social and creator-video client; CI passed, but live staging signup, Gmail receipt and device acceptance remain unaccepted) |
| Backend | `3f1ed2b744a825f1040667d8600f273610916d23` (2026-12-02 observed current mainline; includes the latest InstaBox wake/recovery repair and subsequent backend commits; native direct-to-MX mail remains separately gated by live egress, DNS, bounce ingress and Gmail delivery acceptance) |
| Data Centre | `da224def84e39fe72ec5ed557b01c1cef6c2772c` (2026-11-30 current mainline; includes merged PR #156 durable video originals/HLS/posters, recovery cleanup outbox, creator channel detail and transactional subscribe/unsubscribe, plus PR #158 canonical realtime ticket encoding; isolated encrypted restore and runtime CI passed; B2/R2 provider acceptance remains separate) |
| Testagram API control plane | `main` (governance-only; intentionally excluded from the six-runtime source lock) |
| Algorithm | `f00a303e4d86c2d96b6756e5fe6db40984b83370` (2026-11-30 current mainline; PR #37 merged to ensure feed contract documentation changes trigger CI; stateless ranking of Backend-authorized candidates) |
| Federation | `a4a8bb8c4c715fa02029d7ed85accfefef05236f` (2026-11-30 current mainline; includes PR #62 atomic bounded remote-follower fan-out, PR #63 formatter workflow removal, and PR #64 canonical Backend consent revalidation before outbound delivery; live peer interoperability remains unaccepted) |
| CDN | `0e19f8701e86bd4bcd1c9676400e8bcb97a26ce0` (2026-11-30 current mainline; includes merged PR #147 fail-closed private media monitoring and PR #150 canonical gateway/R2 ownership documentation reconciliation; live media host cutover remains unaccepted) |


**2026-11-30 push, wallet and recovery reconciliation:** Backend mainline is now `80f0a50a12fdbc3746cf506e7d3289b31dc376ff`; merged PR #665 adds durable native FCM/APNs dispatch with encrypted per-device tokens, bounded leases, retries and uncertain-outcome handling, PR #669 adds generic privacy-safe visible Android notification envelopes and permits FCM-backed iOS without separate direct APNs credentials, and PR #670 keeps suspended machines under native wake-on-request unless separate watchdog approval is explicitly enabled. PR #676 narrows the social-core preflight to the five relations used by `kind=posts`; PR #677 adds the media metadata and replica schema used by media URL attachment. Federation mainline is `a4a8bb8c4c715fa02029d7ed85accfefef05236f`; PR #62 makes remote-follower fan-out atomic, bounded and replay-safe, PR #63 removes its temporary formatter workflow, and PR #64 revalidates canonical Backend consent immediately before each outbound delivery. Opted-out/deleted/stale-identity actors are dead-lettered; Backend outages defer rather than send. Flutter mainline is `f64463b5180e42fa64784c32f54c4b7048d4ed5c`; PR #178 uses exact KES minor units and PR #180 persists creator-tip idempotency across app restarts. Flutter PR #179 is merged and its client token registration, foreground/opened notification routing, sign-out revocation, lifecycle race protection, APNs entitlements and unsigned iOS CI build are source/CI accepted. PR #183 is now merged at `3e7e8aa728ba073cb17df3d0a9eddf54f512e215`; push preference edits fail closed until the authoritative server values load, and failed saves do not replace server state. Actual Android/iOS device registration and notification delivery remain unaccepted. The Backend dispatcher remains disabled by default. No Firebase provider credentials, production migration, real Android/iOS delivery, live Federation peer acceptance, or production InstaBox deployment is implied by these source merges.

### Previous source baseline — retained for audit (2026-11-23)

| Repository | Previous baseline commit |
|---|---|
| Flutter | `453a9f35d4cf53f93f25ac1224a37556d74a5699` |
| Backend | `fe5b5f610814c4f76812b5b437c14bfecb792bee` |
| Data Centre | `9785fd7d13e572319d60c7694ad1cabb8bcc81dd` |
| Testagram API control plane | `f9ece1697bbd679940c80fac7b3cd14028f6b0c9` |
| Algorithm | `3b6a54d5978f8dc33b853698366c0adc110f9614` |
| Federation | `0f25d853e5ea5ac546eb1d05847086d387eb2a1c` |
| CDN | `e0a6e0fd22c934a5bfb6a0a4b9686f33e0fa5ab7` |

The original gate lock date remains 2026-11-23. This historical table is retained so later source-baseline refreshes do not erase the prior review record.

**2026-11-29 source-pin reconciliation (supersedes earlier rows in this section):** the current immutable runtime pins are Backend `3265deed069e546dd5fcdd89124f7f86c7124a38`, Data Centre `8751c53260f969b12e90e049b7b99f43fa9a24d4`, Flutter `14fdfa152f2bc00e757fa3f3a9389c87f70af033`, CDN `b831c29589633ce625dbef7f3345ff11b3a92ffc`, Algorithm `c8c132654ece985f1150cdd5f7fc79f0a70664d3`, and Federation `cf6a88fe3acfaa5324e1b611d4bebd55b473a6ee`. The API control plane is governance-only and intentionally not self-pinned; its `main` branch is authoritative and is excluded from the six-runtime `sources.lock.json`. Flutter PR #176 adds a bounded retry for four exact read-only wallet capabilities after the edge confirms readiness; it explicitly does not replay M-Pesa STK Push or wallet transfers. The control-plane pin refresh is PR #189. Backend PR #646 adds the private Data Centre platform API client, typed feature-flag/event/audit operations, and best-effort native-mail acceptance telemetry after the Backend outbox commit. Backend PR #647 synchronizes a VPS-generated token into both protected runtime environments, preserves it across deploys, and adds a valid-token/invalid-token acceptance probe. Backend PR #651 and Flutter PR #177 add the authenticated encrypted push-device lifecycle and matching API client; provider dispatch, Firebase/APNs token acquisition, native entitlements and real-device delivery remain unaccepted. Backend PR #651 adds authenticated push-device registration/list/revocation with AES-256-GCM token encryption, account-bound associated data, provider-scoped token hashes, ownership-safe upsert, and rate limiting; the durable push dispatcher and live FCM/APNs delivery remain unaccepted. The merged source is not live production evidence until the explicitly confirmed InstaBox deployment executes and those probes pass. Pins are source provenance, not deployment attestations, live mailbox delivery or live-device acceptance.



**InstaBox wake implementation status (2026-11-29):** the canonical CDN Worker is the sole provider lifecycle and Durable Object recovery owner. The Backend API gateway delegates through a Cloudflare service binding; the native SMTP bounce Worker traverses that same edge; the exact M-Pesa callback is the only additional provider webhook write replayed once because Backend verifies Safaricom status and settles idempotently by CheckoutRequestID. Flutter safe reads and readiness markers are wake-aware. Media, apex and WWW have target-service readiness probes. This is merged source and CI evidence only; no Cloudflare route, Worker, DNS, InstaBox machine or production secret has been changed by this work. G8 remains NOT ACCEPTED pending the approved production cutover and real cold-start matrix.

The merged Flutter baseline now includes the creator-tip journey: recipient resolution, explicit user confirmation, KES amount bounds, retry-stable idempotency, and the existing Backend wallet ledger capability. This is source/CI evidence only; it does not attest live wallet funding, settlement, payout, or production availability.

A source pin is not a deployment record. Every accepted staging and production run must separately record the actual running image digest and source revision. Mutable tags such as `main` and `latest` are not acceptable release identities.

The 2026-11-26 video isolation correction is now merged on Backend and Data Centre mainline. Backend PR #571 places PostgreSQL on the internal video-private network while keeping Caddy off it; Data Centre PR #126 removes the video service from shared platform/edge networking and host port publishing. Its CI also applies the immutable out-of-order Backend migrations only after their prerequisites and proves the video API and FFmpeg worker can reach the database and media volume. These are source and isolated-CI results, not a live staging or production attestation.

## 3. Locked acceptance gates

A gate passes only with a reproducible test against the exact deployed build and environment. Static inspection, unit tests, successful image publication, healthy process liveness, or a merged PR alone cannot pass an end-to-end gate.

### G0 — Source, contract and build integrity

- All seven repository heads used by a release are immutable and recorded.
- The six runtime source pins in `contracts/sources.lock.json` match the reviewed provider commits; all pinned source paths exist.
- Provider OpenAPI/event snapshots match their pinned provider source byte-for-byte.
- Public and private OpenAPI lint, generated SDK build, typecheck, unit tests, Backend route inventory and cross-repository contract audits pass.
- Every cross-service edge has a named provider, consumer, version, authentication direction, request/response schema, timeout, error mapping and idempotency rule.
- The API governance repository remains build-time only.

**Fail if:** any source pin drifts, a route is registered but represented as fully supported without handler evidence, a snapshot is stale, private routes enter public OpenAPI/SDKs, or a consumer/provider contract differs.

### G1 — Flutter → Backend native account and user journey

- Ordinary self-service signup and login are identity-independent. Government ID, ID number, selfie, identity evidence, manual identity review, identity approval, identity-evidence storage and identity-service readiness must never be required for a basic account.
- The separate identity-assurance application is optional, disabled by default, and may gate only a specifically designated protected capability. Its absence, outage or schema unavailability must not affect ordinary signup, email verification, login, refresh, recovery or logout.
- Flutter uses only the Testagram-native Backend login/refresh/recovery/session path. No external identity-provider endpoint, SDK, JWT, database, server key, session, or fallback is permitted in the supported runtime.
- Access JWTs remain short-lived and in memory; only opaque rotating refresh tokens are stored in platform secure storage.
- Backend validates signature, issuer, audience, expiry, token version, session ID, canonical user ID, live PostgreSQL session, canonical account enabled/disabled state, verified email and password-reset state. Native session creation, refresh, access-token validation and readiness do not query or require the optional identity-provisioning schema.
- Exercise ordinary public registration through `POST /api/auth/signup` using email, username and password; optional Terms, Privacy and age declarations must not block account creation; complete email verification before login, then test refresh rotation, logout, logout-all, password recovery and session restoration. Government ID, ID number, selfie, identity evidence, manual review and identity approval are not signup/login prerequisites.
- Exercise authenticated profile read/update, post create/read, feed retrieval, media grant retrieval and denial for expired/revoked/foreign credentials.
- Verify web and Android builds on real browsers/devices; prove no service token, storage key, private host, or database credential is bundled into the client.

**Fail if:** any request, build, runtime container, environment contract or client SDK depends on an external identity provider; any provider token is accepted; any ordinary account flow requires government ID, selfie, identity evidence, manual review or identity approval; or native session checks can be bypassed.\n\n**Fail if:** a revoked/expired/wrong-audience token is accepted, a refresh token is replayable, a disabled canonical account is accepted, the client calls a private service directly, or user data is lost across refresh/logout/restore.

### G2 — Backend → Algorithm ranking

- Backend calls private `POST /v1/feed/rank` with its dedicated service credential, API version and request ID.
- Request contains at most 200 candidates; requested result limit is at most 50; feed mode matches the published enum.
- Algorithm returns only unique IDs from the submitted candidate set and bounded valid scores/reason codes.
- Test absent/wrong service token, malformed JSON, duplicate/foreign IDs, oversized candidate set, timeout, 5xx, process restart and ranker unavailability.
- Backend rehydrates canonical records and rechecks blocks, privacy, moderation, follow policy and visibility after ranking.
- Ranking outage follows the explicit safe chronological fallback; ranking must never widen access.

**Fail if:** ranker can fetch arbitrary posts, create/authorize product data, return foreign IDs, or a timeout yields an empty/success response that hides the failure.

### G3 — Backend ↔ Federation private trust and protocol acceptance

- Backend → Federation uses its dedicated ingress credential; Federation → Backend uses a separate credential. Each has distinct audience/scope and independent rotation.
- Verify private DNS/network reachability, version headers, request IDs, idempotency keys and bounded timeouts.
- Verify Backend post transaction and outbox event are atomic; Federation acknowledges only after durable acceptance; duplicate activity IDs are idempotent.
- Test actor eligibility, account suspension/deletion, consent, protected/followers-only/direct visibility and stale remote state.
- Before enabling public workers, prove inbound HTTP Signature verification, key ownership/rotation, digest/date handling, replay protection, SSRF controls, durable inbox, supported activity projection, Follow/Undo, recipient deduplication/fan-out, bounded retry, dead-letter inspection and operator replay.
- Run interoperability against at least one independent Mastodon-compatible ActivityPub peer. AT Protocol/DID/lexicon/feed-generator acceptance is a separate protocol gate and cannot be inferred from ActivityPub.

**Fail if:** Federation can create a local account or canonical post, bypass Backend authorization, accept unsigned/replayed inbound activity, or mark a non-durable activity as accepted. Public federation remains disabled until the full gate passes.

### G4 — Backend ↔ Data Centre private platform and media lifecycle

Treat the platform API and media lifecycle API as separate interfaces; do not claim the five media routes prove the broader platform contract.

- Prove Backend's typed platform client (or explicitly mark the platform edge unsupported); match every consumed platform route to provider handler, auth, schema, status code and tests.
- For media, exercise the five private routes: `upload-url`, `verify`, `status`, `download-url`, and `delete` under `/internal/v1/media/*`.
- Confirm the media service is attached to the Backend-owned private network, has no public host port, uses its separate media database, and accepts only its dedicated service token plus API version.
- Treat the Backend native virtual-storage path and the Data Centre dedicated media service as two distinct lifecycle implementations; never combine their receipts or call one a substitute for the other.

  **Backend three-provider media path:** Backend's canonical media metadata/replica ledger and `internal/virtualstorage.Replicator` use Instabox VPS MinIO as the primary media-byte store and Cloudflare R2 + Backblaze B2 as two independent media-byte replicas. Run the guarded `TestLiveMediaReplicationLifecycle` against dedicated staging buckets for ordinary `media-private` and `media-public` namespaces only. Identity-evidence is never part of the ordinary three-provider replicator. Verify actual PUT, independent GET/size/SHA-256 at all three stores, MinIO-primary restoration from a verified surviving replica, missing-R2 repair, same-size B2 corruption repair, tombstone deletion from all three stores, and no ready/public state before all required receipts match.

  **Data Centre dedicated media path:** the optional `media` Compose profile uses a separate `MEDIA_DATABASE_URL` and durable outbox, with B2 as media-byte primary and R2 as media-byte replica. Its MinIO + R2 sidecars are metadata mirrors only, not a third media-byte copy. Run the guarded Data Centre `TestLiveMediaReplicationRestoreDelete` workflow to verify actual B2/R2 PUT, GET, HEAD, size/content-type/SHA-256, primary restore, replica repair, retry and deletion. Then exercise Backend's five private routes: `upload-url`, `verify`, `status`, `download-url`, and `delete` through the typed client.

- For both paths, use only explicitly designated staging buckets. Verify signed upload expiry/content type/size limits, durable receipt, destination read-back, reconciliation, retry after process/worker interruption and deletion tombstones. Never treat a successful PUT, ETag, metadata sidecar, or CDN cache entry as a verified media-byte copy.
- Keep Backend `MEDIA_REPLICATION_ENABLED` and `FRESH_MEDIA_ENABLED` disabled until their respective staging paths pass; the Data Centre media profile must not be started against production providers as a substitute for staging acceptance.
- Exercise provider outage, partial replication, duplicate completion, expired upload grant, delete retry, stale metadata and worker restart for each implementation separately.

**Fail if:** a successful PUT is treated as replication, ETag is treated as SHA-256, a one-copy object becomes ready, a provider credential reaches Flutter/CDN, or Data Centre becomes the product authorization authority.

### G4-TV — Creator video upload, HLS playback and engagement

This is a separate end-to-end gate from provider replication and CDN origin acceptance. Passing the private-network and FFmpeg worker CI does not pass live account acceptance.

- Use a dedicated native Testagram staging account and a generated disposable MP4. Create or reuse its dedicated creator channel, upload the video as private/unpublished, and poll the processing state until it is ready.
- Before explicit publication, confirm the private/unpublished video returns not found from the public manifest and does not appear in the public feed.
- Publish explicitly through the owner-authenticated Backend route. Confirm the item appears in the Flutter-consumed feed with public visibility.
- Fetch the master and variant HLS playlists and at least two segments through the Backend proxy. Seek with a byte-range request for bytes 0-1023 and require HTTP 206 plus a Content-Range header.
- Confirm invalid-signature and expired playback tokens are rejected. Data Centre unit coverage includes a correctly signed expired token; the staging harness checks expired and tampered tokens through the public HLS route.
- Submit a view twice with the exact same X-Playback-Session; the first must count and the retry must not. Like twice from the same account and prove the counter increments once. Create a comment and retrieve it.
- Run the Flutter Android integration test against the same disposable video; prove feed loading, HLS playback and seeking. The Backend workflow hands the short-lived staging access token, video ID and title to the emulator through newline-delimited, injection-checked GitHub step outputs.
- Delete the disposable video through the owner-only DELETE /api/video/uploads/{video_id} route. Confirm subsequent status is not found and the video is absent from the public feed. The protected workflow also has an always-run cleanup step guarded by the created video ID.

**Manual staging prerequisites:** Configure TESTAGRAM_STAGING_API_URL as a clean HTTPS staging origin and TESTAGRAM_AUTH_SMOKE_EMAIL / TESTAGRAM_AUTH_SMOKE_PASSWORD as secrets in the Backend repository's protected staging environment. Dispatch .github/workflows/video-e2e-staging-acceptance.yml manually and explicitly confirm staging-only execution, temporary public-feed publication and cleanup. The workflow rejects production hostnames. Do not paste credentials into chat.

**Current status:** source and isolated CI coverage is merged and green; the live staging account/video workflow has not yet been dispatched because the protected staging origin and test-account secrets have not been supplied/configured. Production deployment remains manual and untouched.

### G5 — Backend → CDN → origin → object storage

- Verify canonical media host ownership and that the Go CDN is the only viewer-facing delivery path for its assigned hostname.
- CDN origin authentication and Backend viewer assertions are separate credentials with separate audiences and rotation.
- Public cache miss: Backend confirms canonical asset status is ready and visibility is public before CDN can cache.
- Private media: Backend validates the current viewer and issues a short-lived object/viewer-bound assertion. CDN relays it to Backend origin using a separate CDN origin credential. Raw user JWT is never forwarded to origin.
- Test missing, malformed, wrong-object, wrong-viewer, expired and revoked assertions; wrong origin credential; authorization denial; origin redirect; origin outage; deletion and visibility change.
- Verify private responses bypass all shared caches and return no-store; verify public cache headers and purge-before-delete/visibility-change.
- Exercise GET, HEAD, byte ranges, conditional requests, content length/type, cache isolation and no stale private response after origin outage.
- HLS is a separate acceptance: manifests, init fragments, segments, keys, token expiry/refresh, range and player behavior must all be authorized. Do not re-enable legacy playback proxy or arbitrary URL passthrough.

**Fail if:** a public object is inferred from key prefix, private bytes enter a shared cache, CDN accepts a missing viewer assertion for private content, CDN origin credential doubles as viewer authorization, or a provider fallback bypasses Backend.

### G6 — Coordinated off-host backup and restore

- Produce a consistent backup set covering canonical Backend PostgreSQL and its three-provider replica ledger, the separate Data Centre `MEDIA_DATABASE_URL` ledger/outbox when that profile is enabled, actual MinIO/R2/B2 media bytes for the Backend path, actual B2/R2 media bytes for the Data Centre path, Federation protocol/outbox/inbox/cursor state, and required deployment/configuration material.
- Secrets/private keys must be backed up through the approved encrypted recovery process; never place raw secrets in artifacts or logs.
- Restore to isolated infrastructure, not over production.
- Verify database integrity and migration state, account/session revocation semantics, representative object bytes/checksums, public/private authorization, deletion tombstones, Federation cursor/delivery idempotency and all service readiness.
- Record backup timestamp, restore timestamp, measured RPO/RTO, checksums, key recovery, restore ordering, failed-step handling and rollback/forward-recovery instructions.
- Perform a second restore from the restored backup or otherwise prove the backup itself is independently readable and complete.

**Fail if:** only a PostgreSQL dump is restored, objects are missing, metadata points to absent objects, private authorization changes, Federation replays duplicate side effects, or restore is tested destructively on production.

### G7 — Public routing, edge security and runtime deployment

- Resolve one canonical apex/www behavior and make Cloudflare, Caddy, Pages and smoke tests agree.
- Validate distinct API, media, web and federation hostnames, TLS, DNS ownership, origin hostname and certificate behavior.
- Confirm no competing Cloudflare Worker route owns the Go CDN's viewer-facing hostname.
- Enable trusted Cloudflare client-IP headers only when the origin network admits traffic exclusively from trusted Cloudflare paths.
- Deploy exact pinned immutable images to staging and capture source SHA, image digest, config version, health/readiness, network topology and deployment timestamp.
- Run external HTTP checks and authenticated functional probes. Process liveness alone is insufficient.
- Run rollback rehearsal using the last accepted immutable image set.
- Promote the exact accepted staging artifacts to production only after explicit approval, then repeat production probes and functional journeys.

**Fail if:** a hostname routes to the wrong origin, a direct-origin bypass defeats edge controls, the running digest is unknown, deployment uses a mutable tag, or a failed smoke is waived without root-cause resolution.

### G8 — Unified notification event, inbox and channel delivery

- Backend PostgreSQL is the only canonical owner of notification events, inbox rows, read state, preferences and channel delivery state. Data Centre's separate notification service/tables must not become a competing product source of truth; any future use must be an explicitly versioned projection with Backend-owned authorization.
- Every business notification event must be inserted in the same transaction as its originating action and deduplicated by recipient plus stable event key. Verify rollback removes both event and inbox projection, and retry creates no duplicate.
- REST inbox reads and read-state mutations remain authoritative. SSE is a read-only change signal with an opaque recipient-bound replay cursor; writing an SSE frame is not a provider delivery acknowledgement and must never mutate read state.
- Push requires authenticated Android/iOS device registration and revocation, strict platform/provider pairing, account ownership enforcement, encrypted token storage with key rotation, token-hash uniqueness, and no token disclosure in responses or logs.
- A push worker must claim rows using bounded leases and SKIP LOCKED, re-check recipient preferences and active devices immediately before send, apply bounded exponential retry, classify permanent provider rejection, disable invalid tokens, recover expired leases, and expose dead-letter/uncertain outcomes. Provider success must be recorded only after an FCM/APNs acceptance response; ambiguous timeouts must not be silently marked sent.
- Email delivery must respect explicit category consent, verified addresses, unsubscribe and consent withdrawal. Existing native-mail social email workflows use a separate mail outbox today; they must not be represented as integrated notification_deliveries(channel='email') until an idempotent bridge and end-to-end delivery evidence exist.
- Test recipient isolation, cross-account device-ID takeover, duplicate event replay, transactional rollback, unread/read reconciliation, SSE disconnect/reconnect, worker restart, provider outage, invalid-token response, preference changes during a lease, consent withdrawal and duplicate/ambiguous provider responses on the exact deployed build.

**Current source-level position (2026-11-30):** Backend now has authenticated push-device registration/list/revocation APIs. Device tokens are stored AES-256-GCM encrypted with account-bound associated data, provider-scoped hashes, ownership-safe upsert and rate limiting. The unified event ledger creates durable push-delivery records only when an enabled device exists and notification preferences allow. However, no Backend consumer currently drains those push deliveries to FCM/APNs; the Data Centre notification service provides the in-app SSE stream, not native provider dispatch. Device lifecycle and the durable queue are source-present, but provider delivery, retry/dead-token handling and real-device acceptance remain incomplete. Social follower/new-post email continues through separate consent-based native-mail outbox paths. This gate remains **NOT ACCEPTED** until the provider dispatcher, credentials, retry/revocation behavior and real-device delivery are implemented and accepted.

### G9 — Messaging and call end-to-end encryption

- Select and approve a reviewed, interoperable E2EE protocol and maintained implementation library before writing protocol code. Do not invent a Testagram-specific cipher, ratchet, key agreement or home-grown substitute.
- Implement a complete device lifecycle: authenticated device enrollment, identity-key verification, signed prekeys, atomic one-time-prekey claims, replenishment, revocation, identity rotation, multi-device trust and documented recovery after device loss.
- Establish authenticated encrypted sessions with forward secrecy and post-compromise recovery. The server must not be able to substitute recipient identity keys silently; key changes require explicit client-visible verification.
- Keep message send/edit and encrypted attachments fail-closed until both sender and recipient have usable, verified device keys and a protocol-backed session. Never accept caller-asserted ciphertext as proof of encryption and never fall back to plaintext.
- Encrypt attachments client-side with independent random content keys and authenticated encryption before upload. CDN/Data Centre may store and transport ciphertext only; metadata, thumbnails, previews and temporary files must not leak plaintext.
- Treat voice/video calls as a separate security gate: authenticated signaling, WebRTC DTLS-SRTP, peer identity/key binding, rotation/rekey and encrypted recording policy must be proven before calls are described as E2EE. Signaling tickets or call-history rows are not evidence of encrypted media.
- Test unknown/stale/replaced identity keys, revoked devices, replayed and exhausted prekeys, concurrent prekey claims, offline delivery, multi-device delivery, lost-device recovery, attachment tampering, backup/restore, downgrade attempts and malicious relay behavior. Complete an independent protocol/security review and interoperability tests.

**Current source-level position (2026-11-30):** Backend deliberately fails closed with E2EE_NOT_READY for message send/edit until a verified device-key lifecycle exists. Flutter still lacks a complete device identity, prekey, ratchet/session, multi-device recovery and encrypted-attachment subsystem. No approved protocol and complete key lifecycle have been implemented. This gate remains **NOT ACCEPTED**; keep encrypted messaging and E2EE call media disabled rather than implying protection that is not present.

## 4. Execution order and release decision

1. Refresh source pins and provider snapshots; pass G0.
2. Deploy a fully isolated staging topology with distinct staging secrets and buckets.
3. Pass G1 identity and user journeys.
4. Pass G2 ranking and G3 private federation ingress; keep public federation disabled until its extended protocol acceptance is complete.
5. Pass G4 media/platform and G5 CDN/origin.
6. Pass G6 coordinated restore.
7. Pass G7 routing, failure injection, monitoring and rollback.
8. Pass G8 notification event, inbox, push and consent-aware email acceptance; do not claim unified push/email readiness before provider and real-device evidence exists.
9. Pass G9 messaging and call E2EE protocol, device lifecycle, attachment and independent security acceptance; retain fail-closed behavior until then.
10. Freeze accepted image digests and produce a signed/evidence-linked release manifest.
11. Obtain explicit production approval, deploy the same artifacts, and repeat public/functional probes.

**Release rule:** any failed or unexecuted P0 gate means NOT ACCEPTED. A staging pass does not automatically approve production. Production activation flags remain at their reviewed safe values until their own gate has passed.

## 5. Evidence record required for every test

Each result must contain:

- Gate and test-case ID.
- Repository and exact source commit for each participant.
- Exact image digest for every deployed participant.
- Environment identifier (staging or production), not secret values.
- Workflow URL/run ID and/or signed test report.
- Timestamp, request/correlation IDs and sanitized logs.
- Expected result and actual result, including HTTP status and response schema where relevant.
- Provider/object IDs and SHA-256 where media is involved (never credentials).
- Reviewer, pass/fail/blocked status, defect link and rollback/repair action.

No test may report PASS if it ran against an unpinned or unknown build.

## 6. Initial verified position at lock time (2026-11-18)

- Backend, Data Centre and Testagram API CI runs were observed green on their reviewed commits; Algorithm tests and image publication and Federation CI/image publication were observed green. These are repository-level results, not live inter-service acceptance.
- Backend's InstaBox deployment workflow validated inputs but its actual deployment job was skipped pending explicit dispatch confirmation.
- Flutter's scheduled domain smoke failed because apex returned HTTP 200 where the workflow requires HTTP 308 to www; www shell probes succeeded in that run.
- CDN's canonical-host routing workflow failed during preflight; no Cloudflare cutover was reached.
- Backend native virtual storage has a three-provider MinIO/R2/B2 media replicator and live lifecycle test; the existing provider workflow did not yet invoke that media test. A guarded invocation is proposed in Backend PR #359 and has not yet produced live staging evidence.
- Data Centre's separate media profile is a B2-primary/R2-replica byte lifecycle with MinIO/R2 metadata sidecars only. It has a separate media database and outbox; it is not the third copy in Backend's MinIO/R2/B2 pipeline. Its guarded B2/R2 smoke has not been run against staging buckets.
- Algorithm service authentication and Federation private ingress have source-level contract coverage; deployed service-to-service staging acceptance remains unproven.
- Federation public inbound projection/fan-out/interoperability and HLS acceptance remain gated.
- At the initial lock, the source registry had Data Centre pinned 35 commits behind its then-current main. That earlier drift was addressed in the preceding source-refresh work; the subsequent native-auth merges required the additional six-repository baseline refresh recorded in Section 7.


## 8. Required CI execution for this refreshed baseline

The API contract validation workflow must execute the same full sequence on this PR head:

1. `npm run sources:checkout` — sparse-checkout each immutable runtime pin using only active source directories; no retired runtime source is checked out.
2. `npm run lint:openapi` and `npm run lint:internal-openapi`.
3. `npm run typecheck`, `npm run build:sdk`, and `npm test`.
4. `npm run audit:backend-routes`, `npm run audit:cross-repo`, `npm run audit:locked-acceptance`, `npm run audit:tv-health-contract`, and `npm run audit:flutter-backend`.
5. Flutter validation: `dart format .`, `dart analyze`, and `dart test`.

The cross-repository audit must prove that every listed source path exists at its pinned commit, all checkouts resolve to the exact lock SHA, all provider snapshots match their pinned source files, and the Backend/Data Centre media and service-auth contracts remain aligned. A successful workflow on an earlier source-pin set does not satisfy this PR.

## 7. Post-merge verification — 2026-11-18

The following native-identity integration changes are now merged:
- Backend PR #360 — dedicated Data Centre identity-evidence bridge and staging auth acceptance workflow.
- Data Centre PR #93 — private identity-evidence namespace, separate service credential and B2/R2 lifecycle smoke.
- Testagram API PR #99 — native bearer authentication contract alignment.
- The current source baseline above is refreshed to the six runtime repositories' observed `main` heads. The five provider OpenAPI/event snapshots were compared with their current provider source files and are byte-identical.

Observed CI evidence on the merged integration commits:
- Backend CI run `44376987763`, self-hosted stack validation `44376987767`, Go security checks `44376987832`, and container publication `44376987881` completed successfully.
- Backend deployment workflow run `44376987784` completed its input-validation job, but the actual `Deploy backend and private services` job was **skipped**. This is not deployment evidence.
- Data Centre PR #93 CI and API PR #99 contract CI passed on their reviewed PR heads; these results do not substitute for the refreshed source-pin audit on this control-plane PR.

Still unexecuted or blocked:
- The Backend native-auth staging smoke has not been dispatched. It requires the dedicated GitHub `staging` environment origin and test-account secrets, plus explicit staging-only confirmation.
- The Data Centre live provider smoke has not been dispatched. It writes and deletes temporary objects and requires explicitly designated staging B2/R2 buckets and the manual confirmation input.
- The Backend three-provider MinIO/B2/R2 lifecycle and the Data Centre B2/R2 lifecycle remain separate acceptance paths; neither has live end-to-end evidence recorded here.
- The Backend retirement candidate now implements real WebAuthn registration/assertion ceremonies, credential encryption, challenge expiry/replay protection, and Backend-issued MFA elevation. Staff-review production activation remains gated until the live Admin Console-to-Backend readiness handshake, independent enrollment, deployed credential ceremony, replay rejection and protected-action elevation pass against the production-like PostgreSQL stack.
- Public registration, media replication, Federation delivery, CDN domain cutover and production feature activation remain subject to their individual gates and explicit approval.

**Decision: NOT ACCEPTED for end-to-end staging or production until all required gates have passing evidence.** Merged branches and green repository CI do not waive the live integration, restore, security or deployment gates.

### Temporary immutable review pins for the open integration PRs

The following source pins are intentionally temporary review baselines for open provider pull requests. They identify immutable commits, not merged mainline or deployed releases. After the provider PRs merge, refresh `contracts/sources.lock.json`, this document's baseline table, and all source snapshots to the resulting merged mainline SHAs before release acceptance.

| Repository | Review PR | Immutable review commit |
|---|---|---|
| Backend | [PR #424](https://github.com/Trendyzima/Testagram-backend-/pull/424) | `c627858a295fbf45b6dbdeeb54d2a5aa0a989470` |
| Algorithm | [PR #27](https://github.com/Trendyzima/the-algorithm/pull/27) | `88b2ae0eb81e127768aaf4ef1ed19495ce6fda20` |


## 9. Federation source-pin reconciliation — 2026-11-21

Federated Content PR #50 (pgx dependency security/reliability update) was merged to `main` at `b44eca07a9c7641cf03ee685c025bcfe6dfc7858`. Both post-merge checks (`test` and `image`) completed successfully on that exact commit. The current federation source pin in `contracts/sources.lock.json` and the seven-organ registry is refreshed to this merge commit; PR #50 is recorded in the registry's merged pull-request history. This source refresh is not live federation deployment or protocol acceptance evidence.


## 10. Native MFA revocation and WebAuthn configuration hardening — 2026-11-21

The Backend review pin now includes credential-bound MFA elevation and shared WebAuthn RP configuration attestation. Every privileged identity-review request and Admin Console sensitive action rechecks the exact authenticator used for step-up against PostgreSQL; revoked, unverified or clone-warned credentials invalidate outstanding elevation immediately. The Backend and Admin Console compare a canonical fingerprint of the configured RP ID and allowed origins; mismatches fail readiness closed. Regression tests cover the token binding, revocation, fingerprint mismatch and canonicalization. This remains source/CI evidence only: the live browser authenticator ceremony, recovery, and production origin have not yet been accepted.


## 11. Seven-organ source-pin refresh — 2026-11-21

The bridge records four runtime organs at their latest merged mainline revisions and separately pins Backend PR #424 and CDN PR #125 as immutable review candidates. Their actual mainline SHAs remain recorded independently in the seven-organ registry. The API Control Plane remains a governance repository and is not a runtime organ dependency.

| Organ | Repository | Locked source revision | Integration status |
|---|---|---|---|
| Flutter client | `Trendyzima/testagram-flutter-client-` | `1f58971720c7a72139d56900a5895c49fa105639` | Mainline; PRs #112 documentation cleanup and #113 retired-provider test-label cleanup merged |
| Backend | `Trendyzima/Testagram-backend-` | `a793c55db8b5c258524bfef4b8872f5c6c1038e5` | Mainline; PR #436 candidate `93da847b74d2e874595d113deacbbcda3c283b3a` is stacked on PR #424 candidate `cc33913f0fd4e86669f7c717e12b2503990e6d88` |
| Data Centre | `Trendyzima/Testagram-data-centre-` | `ada6f26a289775720bb47a639242dbd868388055` | Mainline; PR #116 identity-evidence OpenAPI candidate `f3abef58743d27d7a8f62b15fae7e3f7509ee1ef` |
| CDN | `Trendyzima/cdn-` | `21a254e9f67dc7a8e55dca37151a6db532405e53` | Mainline; PR #125 merged at this exact commit |
| Algorithm | `Trendyzima/the-algorithm` | `3b6a54d5978f8dc33b853698366c0adc110f9614` | Mainline; PRs #28 and #29 ownership documentation merged |
| Federation | `Trendyzima/federated-content` | `3707d9a3f4e4222c23aecb8a97afbaeec45d3c5d` | Mainline; PR #53 candidate `4d7c26861240fae0fc8a69872dc326b3e1b2bbff` adds private Backend contract including remote-subscription verification |
| API Control Plane | `Trendyzima/testagram-api` | `201fd3335c737e7fe36ed34dfa1ec07b03c31047` | Governance-only mainline; this bridge remains an open candidate PR |

The four refreshed mainline pins were compared with their previous locked revisions. The intervening changes were confined to documentation and negative-test-fixture cleanup and did not alter runtime source paths or provider snapshots. Backend and CDN candidate commits are intentionally not described as merged mainline revisions. Once PRs #424 and #125 merge, refresh both pins to their exact merge SHAs and regenerate all relevant route/source evidence before accepting the integration.

This source refresh fixes source-pin drift; it does not prove deployed interoperability. The exact contract CI run on this refreshed baseline must pass before the bridge is merge-ready.

## 11. Seven-organ wiring and provider-residue verification — 2026-11-21

API contract CI run `44896464421` passed both Node and Dart validation against the current bridge candidate. The bridge checker now requires the exact six approved runtime edges and six governance edges, rejects duplicate/missing/extra edges, checks each repository's exact owner/name, and rejects duplicate or path-traversing entries in immutable source inventories.

The cross-organ audit verified:
- Flutter-to-Backend native access/refresh/session boundary and the prohibition on direct private-service calls
- Backend-to-Data-Centre private media contract, service-token separation, request IDs, timeout and live native-session checks on user-aware routes
- Backend-to-CDN separation of user JWT, viewer assertion, origin and purge credentials, including assertion issuer/audience/owner/expiry validation
- Backend-to-Algorithm bounded, already-authorized candidate flow
- Backend-to-Federation directional service credentials and durable ingress/outbox contract

The route inventory covers 105 static Backend routes across 50 production Go files; 67 operations are represented in OpenAPI. The native-only scan covers 417 runtime, deployment, configuration and documentation files across all six runtime organs and finds zero active external identity-provider integration.
That zero-active-integration result applies to the pinned Backend PR #424 candidate. Backend mainline is still at `287d8669df9dbfcf2ae34f6f532925ca551de4bd` and retains an unused legacy external identity-provider adapter/source path until PR #424 is independently reviewed and merged; do not describe the default branch as fully purged yet.

The exact 27 remaining historical matches are confined to migration/schema history, forward-only upgrade/cleanup migrations and their migration integration fixture, plus one negative CI guard that asserts retired provider configuration is absent. These records are intentionally retained so installations with the original migration ledger can upgrade safely and so the old schema/configuration can be explicitly rejected. They are not supported runtime code, SDKs, endpoints, credentials, session authorities or fallback paths. Deleting or rewriting applied migration history to make a text search return zero would break migration lineage and is not an acceptable production hardening step.

Flutter PR #113, which removes obsolete provider labels from negative test fixtures, is merged at `1f58971720c7a72139d56900a5895c49fa105639`. Flutter PR #100 remains a live production-routing acceptance gate; Backend PR #424 remains the temporary native-auth candidate pin pending independent review and merge. CI success is not deployment evidence.

## 12. API custom-domain handoff remains a separate CDN acceptance gate — 2026-11-21

CDN PR #125 is ready for independent review at candidate `930f000e030fc920a749b99cae1e0c8c5c01d2b1`. The API Control Plane source lock temporarily pins the CDN PR #125 candidate so bridge CI validates the handoff code; the registry separately records CDN mainline `490119514788c13c327ee05eb4ce068a0f73966e` and candidate status. The candidate is not represented as merged mainline. Its Worker tests (29/29), Wrangler custom-domain validation, workflow syntax, Go tests, race detector, vet, build, runtime-image checks and capacity qualification passed. The PR has not merged and no production Cloudflare mutation or deployment has run.

The candidate requires a second explicit dispatch approval before transferring the exact `api.testagram.site` custom-domain owner from the legacy API Worker to the canonical `testagram-cdn` gateway. A separate post-cutover cleanup workflow then requires its own explicit confirmation and deletes only the detached `testagram-api` Worker after verifying the canonical owner, native API health, protected/private route boundaries and absence of routes, custom domains, schedules, service bindings and tail consumers. It removes only verified proxied A/AAAA/CNAME records for that exact hostname, verifies the new owner, and on failure recovers only to the Testagram-owned gateway. It must never reattach the legacy API Worker as a fallback.

After CDN PR #125 merges, refresh this pin to its exact merge SHA and rerun the bridge. The live hostname must then pass API health, readiness, service identity, media, apex redirect, NodeInfo and real-account WebFinger probes before the CDN organ is accepted.

## 13. Latest end-to-end production evidence — 2026-11-21

- Backend PR #424 application, PostgreSQL identity, native staff WebAuthn, dual-control, schema, security and container checks passed at its pinned candidate. Its InstaBox deployment job was skipped; no live native API deployment is evidenced. Independent review remains outstanding.
- A fresh read-only production smoke rerun still fails: `https://testagram.site/` returns HTTP 200 instead of the required 308 redirect to `www`; apex NodeInfo returns HTTP 200 HTML instead of JSON; and `acct:crissbeat@testagram.site` WebFinger returns HTTP 503. The Flutter web root, sign-in route and Pages.dev shell return HTTP 200. These are real production routing failures, not source-level contract failures.
- The API Control Plane source lock temporarily pins Backend PR #424 candidate `c627858a295fbf45b6dbdeeb54d2a5aa0a989470`, Data Centre PR #114 candidate `8b61fe03eb918d352f78d1142651167b3e9fe21a`, and CDN PR #125 candidate `930f000e030fc920a749b99cae1e0c8c5c01d2b1`. The registry separately records Backend mainline `287d8669df9dbfcf2ae34f6f532925ca551de4bd`, Data Centre mainline `58de0bf36b76f9cd74824901b6a86de29f420c65`, and CDN mainline `490119514788c13c327ee05eb4ce068a0f73966e`; none of these candidates is represented as merged. After either source PR merges, refresh the corresponding pin to the exact merge SHA and rerun the bridge.
- The native-only source audit previously reported 27 intentionally retained historical migration/schema/upgrade-fixture matches. The Data Centre candidate removes its obsolete provider-name negative assertions from VPS CI, so that file no longer needs a historical-residue exception. They are not runtime integrations or fallback authorities. Do not rewrite applied migration history to obtain a misleading zero-text-match result.
- Backend PR #424 now adds a Chromium virtual-authenticator browser test for the Admin Console's actual `navigator.credentials.create()` and `navigator.credentials.get()` flows, including RP/origin/challenge checks and attestation/assertion payloads. This automated UI ceremony complements the PostgreSQL verification/replay tests; it does not replace a physical authenticator and live Backend staging ceremony.
- Registration and privileged staff enrollment remain fail-closed until the browser test passes, the live Backend ceremony/recovery/replay checks pass, and production readiness and independent staff lifecycle gates are accepted.


## 14. Current read-only production endpoint probe — 2026-11-21

A fresh read-only fetch of the public endpoints returned:
- `https://testagram.site/`: extraction returned `empty_content`; this does not establish an HTTP status or redirect.
- `https://testagram.site/.well-known/nodeinfo`: fetch timed out.
- `https://testagram.site/.well-known/webfinger?resource=acct%3Acrissbeat%40testagram.site`: HTTP 503.
- `https://api.testagram.site/healthz`: HTTP 404. This path is not established as a public health operation in the locked API contract, so it is not treated as a public acceptance endpoint.

The WebFinger 503 and NodeInfo timeout confirm federation discovery is still not production-accepted. No DNS, Worker, deployment, secret or feature-flag mutation was performed by these probes. The guarded CDN domain handoff and canonical apex/WebFinger routing remain blocked on review, staging acceptance and explicit production approvals.

## 15. Data Centre candidate cleanup — 2026-11-21

Data Centre PR #114 (`8b61fe03eb918d352f78d1142651167b3e9fe21a`) removes obsolete external-provider-name grep assertions from the VPS CI workflow. Those assertions were text-only negative checks and duplicated the API Control Plane's exhaustive native-only audit. The workflow retains the independent obsolete deployment-variable guard, Testagram Backend image assertion, native authentication configuration check, route assertions and service contract validation. No runtime code, credentials, database schema or production infrastructure changed.

The bridge pins this exact Data Centre candidate, records PR #114 as unmerged candidate evidence, and removes the workflow from the historical compatibility allowlist. The expected historical residue count is now 26; the immutable original migration files and migration-upgrade fixtures remain untouched.

## 16. Latest bridge CI and production blockers — 2026-11-21

- API Control Plane PR #116 candidate `5a9180d35bc26c2c48a2bffb700b9418d6d7a85b` passed Node and Dart CI run `44923230908`. The run verified the seven-organ manifest, six immutable runtime pins, six runtime edges, six governance edges, Flutter/API contract, 105 static Backend routes, 67 OpenAPI operations, 45 Flutter client paths, and native-only authentication audit.
- The native-only audit inspected 418 runtime, deployment, configuration and documentation files across all six runtime organs and found no active external identity-provider integration. The remaining 26 allowlisted matches are confined to immutable historical SQL migration records and the upgrade/compatibility test fixture. The Data Centre VPS CI negative-string checks have been removed in PR #114; the source pin now targets that candidate.
- Backend PR #424 candidate `c627858a295fbf45b6dbdeeb54d2a5aa0a989470` passed Backend CI, PostgreSQL identity/registration/recovery/dual-control tests, native staff WebAuthn PostgreSQL tests, Chromium virtual-authenticator UI tests, security scan, container publish and Cloudflare read-only audit. The production deploy sub-job was skipped; this is not evidence of a live deployment.
- CDN PR #125 candidate `930f000e030fc920a749b99cae1e0c8c5c01d2b1` passed Worker, capacity, CI and no-production-deployment source validation. The guarded production custom-domain handoff has not been dispatched.
- Data Centre PR #114 candidate `8b61fe03eb918d352f78d1142651167b3e9fe21a` has passed Android and encrypted restore-drill jobs; its Go/VPS validation was still running at the last check.
- Flutter production smoke PR #100 remains failing against live production: apex `/` returned HTTP 200 instead of the required 308 redirect; NodeInfo discovery returned HTTP 200 with Flutter HTML instead of JSON; and real-account WebFinger returned HTTP 503. `www`, sign-in and Pages.dev Flutter shells returned HTTP 200. This is an actual routing/federation acceptance failure.
- The Chromium Admin Console harness exercises real browser `navigator.credentials.create()` and `.get()` with a virtual authenticator, but it currently stubs `/api/**` responses. It proves the browser ceremony payload and UI flow, not the live Admin Console-to-Backend/PostgreSQL end-to-end path. A live staging ceremony remains required.
- Staff lifecycle is not complete: `POST /api/staff/invite`, `PUT /api/admin/staff/{id}/role` and `DELETE /api/admin/staff/{id}` currently return HTTP 501. The two-person approval ledger records independent decisions but explicitly does not execute staff lifecycle mutations. Keep staff invitation, role changes and revocation closed until a transactional, independently approved implementation and integration tests exist.
- Backend PR #424, CDN PR #125, Data Centre PR #114 and API Control Plane PR #116 remain candidate/open work at this acceptance snapshot. Do not merge the bridge or declare production acceptance until independent reviews, exact post-merge source-pin refresh, live Backend/Admin Console ceremony, staff lifecycle, production routing and real-account Federation probes pass.


## 17. Authoritative source-pin refresh and apex Federation routing — 2026-11-21

The current `contracts/sources.lock.json` and `contracts/registry/seven-organ-bridge.json` are authoritative over earlier historical snapshots in this document. The exact six runtime pins currently validated by the bridge are:

| Runtime organ | Mainline revision | Review candidate revision |
|---|---|---|
| Backend | `a793c55db8b5c258524bfef4b8872f5c6c1038e5` | PR #424: `cc33913f0fd4e86669f7c717e12b2503990e6d88` |
| CDN | `490119514788c13c327ee05eb4ce068a0f73966e` | PR #125: `21a254e9f67dc7a8e55dca37151a6db532405e53` |
| Flutter | `1f58971720c7a72139d56900a5895c49fa105639` | Mainline includes NodeInfo 2.1, real-account WebFinger, actor and unknown-account smoke; PR #100 is a stale draft based on older mainline |
| Data Centre | `ada6f26a289775720bb47a639242dbd868388055` | Mainline |
| Algorithm | `3b6a54d5978f8dc33b853698366c0adc110f9614` | Mainline |
| Federation | `3707d9a3f4e4222c23aecb8a97afbaeec45d3c5d` | Mainline |

The seventh API Control Plane remains governance-only at `201fd3335c737e7fe36ed34dfa1ec07b03c31047`; it is not a runtime service or hop. Backend PR #424 and CDN PR #125 remain unmerged candidate pins and are not represented as accepted mainline revisions. Each candidate is checked against its exact current mainline by the source checkout/merge validation before the bridge audits the combined tree.

The bridge cross-repository checker now also enforces the public ActivityPub discovery chain: Flutter's production NodeInfo/WebFinger smoke, Federation's public discovery handlers, Backend Caddy's apex proxy to `federation-api:8081`, CDN's apex Worker route, and the separately approved exact-owner WebFinger route removal and rollback workflow. CDN PR #125 now includes a separate default-off approval for the legacy `testagram.site/.well-known/webfinger*` route, exact ID/owner revalidation before deletion, and restoration of the exact prior `testagram-web` route if apex verification fails. Its workflow regression test is part of the CDN CI and is included in the immutable source inventory.

The latest CDN candidate passed CI run #524, Worker tests #209, capacity #457 and no-production-deployment origin validation #93. The bridge's next CI run must pass all Node and Dart audits against this refreshed source set before PR #116 is considered merge-ready.

Production acceptance remains **NOT ACCEPTED** until a separate staging Cloudflare zone proves the same route transition and full API/Federation smoke with staging-specific hostnames and credentials, followed by the three explicit production approvals. The last recorded production routing audit (2026-11-26) showed the WebFinger route owned by `testagram-web`, the apex root returning HTTP 200 instead of the required 308 redirect, NodeInfo returning Flutter HTML, and the real-account WebFinger endpoint returning HTTP 503. This is historical evidence and must be rechecked in an approved staging zone before any production cutover; no new production route audit was performed by this source-pin refresh. No production routing, DNS, Pages, Worker, database, secret or feature-flag mutation is authorized by this source-pin refresh.


## 18. Staff permission mutation fail-closed correction — 2026-11-21

The latest Backend PR #424 candidate is `cc33913f0fd4e86669f7c717e12b2503990e6d88`. A forensic review found that the Admin Console's role-change, revocation and invitation handlers already return HTTP 501, but the permission-change handler still directly updated `native_staff_permission_overrides` after one owner's step-up. That bypassed the required two-person authorization boundary.

The candidate now removes that direct SQL mutation and keeps permission changes HTTP 501 until a transactional executor applies an approved request only after two distinct authorized approvers. A regression test asserts that the handler remains closed and contains no direct permission write. The API bridge source lock includes both the handler and its regression test, and the cross-repository checker enforces this fail-closed rule. The approval ledger's current record-only behavior is not treated as staff lifecycle execution.

This is a security closure, not a completed staff lifecycle. Invitation, role change, revocation and permission change remain unavailable until the two-person executor and its PostgreSQL integration tests are implemented. No production staff access or permissions were modified. Backend PR #432 contains a separate database-level approval-integrity migration and passed CI #3739, but it is stacked on overlapping PR #431. Reconcile/rebase that migration onto the reviewed PR #424 candidate or its accepted mainline merge before merge; the bridge does not treat the stale stack as accepted.


## 19. Live Cloudflare legacy Worker inventory — 2026-11-21

The latest Backend Cloudflare audit #457 verified that the repository token is active and performed a read-only inventory. The active production API custom domain `api.testagram.site` is still attached to the legacy `testagram-api` Worker, not `testagram-cdn`. That legacy Worker script still exists and has legacy `SUPABASE_*` secret/text bindings (`SUPABASE_ANON_KEY`, `SUPABASE_JWKS_URL`, `SUPABASE_PROJECT_REF`, `SUPABASE_SECRET_KEY`, `SUPABASE_URL`); its last recorded deployment is 2026-09-14. This is a live legacy edge artifact and must be removed after the new gateway is accepted, not confused with intentionally preserved historical migration records.

The same inventory confirms that `testagram.site/.well-known/webfinger*` is still routed to `testagram-web`, while apex and www remain attached to Flutter Pages. The existing `testagram-cdn` Worker has an active five-minute Cron trigger and is explicitly excluded from cleanup candidates.

The Cloudflare token is now active; the earlier missing-secret failure is no longer the current blocker. The remaining gates are the separate staging proof, explicit canonical-host/API-domain/WebFinger approvals, successful public API and Federation probes, and then the separately confirmed post-handoff cleanup of the detached legacy API Worker. No production resources were changed by audit #457.


## 20. Backend security-stack reconciliation and fresh CI — 2026-11-22

The immutable source lock remains on Backend PR #424 candidate `cc33913f0fd4e86669f7c717e12b2503990e6d88`. Fresh GitHub evidence confirms Backend CI run #44946760094 completed successfully across all 15 jobs; the InstaBox workflow's input-validation job passed, but its actual `Deploy backend and private services` job was skipped. This is not deployment evidence.

Backend PR #432 head `9f8c977a980f43e64889d8f166579edd67d61871` passed Backend CI run #44947171601 across all 15 jobs, and its Cloudflare domain-routing audit #44947171620 completed successfully as a read-only audit. Its database migration adds immutable request identity/payload, append-only approval evidence, eligibility checks at approval insertion, and an exact quorum check at the final approved transition. It does not implement the application-level transactional staff lifecycle executor and does not authorize enabling staff mutations.

The branch ancestry is still not reconciled. Although PR #432 currently targets branch `native-auth candidate branch` at the #424 candidate head, a direct commit comparison from #424 head to #432 head reports `diverged`, 32 commits ahead and 6 behind, with merge base `c627858a295fbf45b6dbdeeb54d2a5aa0a989470`. PR #431 head is `24eea9f623cf3fb37ca3aa79a9eac8a262785771`; its permission-handler correction overlaps the fail-closed implementation already present in #424. PR #432's historical description still names #431 as its stack dependency. Therefore, changing the PR base reference has not made its commit ancestry mergeable. Do not merge #431 or #432, do not force-push or rewrite their review history, and do not treat a green CI run as proof that the branch is merge-ready. A clean transplant/rebase of only the approval-integrity migration and its required tests onto #424 remains necessary, followed by fresh CI and independent review.

All review submissions remain absent on PRs #424, #431, #432 and API bridge #116. The bridge PR #116 head `3d7114e19c731e337eb8bdcd072056cdca71cac7` passed API contract CI run #44947566386 in both Node and Dart jobs. Its source lock pins Backend #424 and CDN #125 candidates; it must be refreshed to exact merge commits only after those dependencies are independently reviewed and merged.

No production deployment, DNS/domain transfer, Worker deletion, staff permission change or production routing mutation occurred during this audit. The production legacy Worker and WebFinger ownership blockers, separate staging-zone acceptance, and independent reviews remain release blockers.


## 21. Fresh read-only Cloudflare inventory — 2026-11-21 20:36 UTC

Backend Cloudflare audit run #44947171620 completed successfully in GET-only mode. It independently reconfirms that `api.testagram.site` is a production custom domain owned by Worker `testagram-api`; the canonical `testagram-cdn` gateway does not own that hostname. The exact route `testagram.site/.well-known/webfinger*` remains assigned to `testagram-web`. Apex and `www` remain active Pages domains on `testagram-flutter-web`. The `testagram-cdn` Worker still has its `*/5 * * * *` Cron trigger and must remain excluded from orphan cleanup.

The inventory additionally found a separate legacy Worker `testagram-heartbeat` carrying `SUPABASE_HEARTBEAT_RPC_URL` and `SUPABASE_PUBLISHABLE_KEY` bindings, plus a Worker named `xclone-9b4dz1-9b4dz1-8936-20260809`. These are live Cloudflare inventory findings, not approved Testagram architecture or dependencies. They are not authorized for deletion by this audit. Their ownership, route/domain references, schedules, service bindings, tail consumers and operational dependencies must be proven absent before a separate exact-name retirement workflow is proposed. Do not broaden the existing cleanup allowlist or delete either Worker as part of the API gateway handoff.

The same audit reported eight Worker scripts in the account, four custom-domain bindings including the legacy API binding, and the Pages project `testagram-flutter-web`. It completed with no DNS, Worker, Pages, zone or account mutations. Credential values and DNS record contents were intentionally excluded from the audit summary.

This fresh evidence expands the legacy edge inventory beyond the API Worker. The production release remains blocked on a separately accepted staging zone, canonical API-domain transfer, exact WebFinger route transfer, public API/Federation verification, and independent review. No production resource was changed.


## 22. Clean Backend approval-integrity transplant — 2026-11-22

The former Backend PR #432 stack has been reconciled into a new clean candidate, PR #434, directly descended from PR #424's native-auth candidate. The clean branch has one commit ahead and zero commits behind its exact #424 base. It carries only the independent approval-integrity migration, migration runner and Compose wiring, CI fixtures, integration-test updates and migration-manifest tests. It does not copy the overlapping #431 permission-handler correction; #424's HTTP 501 fail-closed staff permission handler and regression test remain inherited unchanged.

PR #434's initial clean transplant CI passed all 15 jobs. Further forensic review identified missing explicit expiry/replay/concurrency coverage and a credential-revocation race at the database boundary. The candidate was hardened to lock approver principal, identity, active role-grant and WebAuthn credential rows through approval commit, and its CI now tests expired-request rejection/expiry transition, duplicate-decision replay, approval-evidence deletion, and a concurrent approval-versus-credential-revocation transaction. The latest head is `eebd2f633f3df4200821a0d390903877fa75726c`; fresh Backend CI run #44964570240 is pending at the time of this update. The previous green run does not validate these newest changes. Independent security review remains absent.

The approval row still records approver identity but does not persist the exact WebAuthn credential ID and ceremony/session evidence used for step-up. The application verifies the authenticator from the recent step-up token, while the database trigger verifies active eligible credentials. This remaining credential-evidence binding must be resolved or explicitly accepted by an independent security reviewer before the approval ledger can be accepted. Staff invitations, role changes, revocations and permission changes remain disabled.

## 23. Staging workflow and live edge inventory gaps — 2026-11-22

A forensic read of CDN PR #125's production routing workflow found that it contains exact-owner API custom-domain and WebFinger route transfer guards, default-off approvals and rollback logic, but it does not execute or verify a separate staging-zone acceptance workflow. The phrase "after staging acceptance" appears in an error message; it is not a machine-verified staging attestation. The CDN repository currently has no staging-specific workflow or staging Wrangler configuration in the candidate tree. The production routing workflow must not be dispatched until a separate staging acceptance artifact exists and is verified against the exact CDN candidate and staging zone.

The latest read-only Cloudflare inventory enumerated the visible zones as `blueski.top`, `streamora.co.ke` and `testagram.site`; it did not show a separate Testagram staging zone. It confirms the live custom-domain owner `heartbeat.testagram.site` is Worker `testagram-heartbeat`, which retains legacy `SUPABASE_HEARTBEAT_RPC_URL` and `SUPABASE_PUBLISHABLE_KEY` bindings. Therefore that Worker is not an orphan and must not be deleted or detached without a separate replacement and migration plan. The inventory also found `xclone-9b4dz1-9b4dz1-8936-20260809`; it had no route, custom domain, Cron or bindings in the observed inventory, but ownership/source provenance still needs verification before any cleanup.

Backend PR #433's guarded cleanup workflow lists heartbeat and the unexpected Worker as separate exact-name candidates, but its custom-domain and consumer preflights should block heartbeat while the live custom domain remains. No dry-run cleanup was dispatched, and no Worker was deleted. The active five-minute `testagram-cdn` Cron remains excluded from cleanup.

The API bridge source lock intentionally remains pinned to the unmerged Backend #424 and CDN #125 candidates. It must not be advanced to PR #434 or any candidate head until the exact reviewed changes are merged and the accepted merge commits are known. No production DNS, route, Worker, Pages, staff permission or deployment mutation occurred.


## 22. Backend approval-integrity transplant supersedes the stale #431/#432 stack — 2026-11-22

Backend PR #434 (`security/native-approval-ledger-integrity-on-424-20261122`) is the clean replacement candidate for the former #432 stack. It is directly based on PR #424's exact native-auth candidate `cc33913f0fd4e86669f7c717e12b2503990e6d88`; Git comparison reports the base as the merge base, 8 commits ahead and 0 behind at the last ancestry check. It excludes #431's overlapping permission-handler correction; the #424 fail-closed permission handler and regression test remain inherited from the base.

PR #434 carries the approval-integrity migration, ordered migration application and Compose mount, PostgreSQL fixtures, migration-manifest checks, and exact WebAuthn RP ID plus credential-ID binding for every new approval. The application decision path now obtains the exact authenticator ID from the credential-bound recent step-up and writes it with the approval record. The approval-quorum trigger checks that exact credential remains active, verified and not clone-warned at finalization. Admin readiness checks the new schema columns.

The latest PR #434 head observed during this update was `f95340a9f81ea3257e8d7fdb48db33b496bed5e6`; its workflow syntax check passed, while Backend CI and the Cloudflare audit were still running/queued. Earlier complete Backend CI on the predecessor head passed all 15 jobs, but did not cover all later exact-credential/readiness changes. The latest commit adds the credential-bound schema requirement to the migration readiness diagnostics. Therefore PR #434 remains draft and unaccepted pending fresh CI on its final stable head and independent security review.

The bridge source lock deliberately remains pinned to PR #424, not #434: #434 is a stacked, unmerged security candidate and must not be represented as an accepted source dependency. Refresh the Backend lock only after the #424/#434 dependency chain is independently reviewed and actually merged; then pin the resulting merge commit, not a moving branch name. PR #431/#432 must not be merged separately.

No production migration, staff permission enablement, deployment, Cloudflare routing change or cleanup is authorized by this candidate. Staff invitations, role changes, revocations and permission changes remain disabled.


## 23. Latest Backend transplant head and CI state — 2026-11-22

A subsequent forensic refresh observed Backend PR #434 at head `25ebde27e54ae8af28b91910846e48158cb1771f`, still directly based on PR #424 head `cc33913f0fd4e86669f7c717e12b2503990e6d88`. Git comparison remains clean: 16 commits ahead, 0 behind. The newest change adds a PostgreSQL negative test proving an approver cannot substitute a different authenticator credential for the exact credential registered to that staff principal.

The Backend CI run `44965224380` is now running against this exact head; its Admin permissions and dual-control PostgreSQL integration job is included. Workflow syntax validation passed on this head. The immediately preceding Backend CI attempts were cancelled as newer commits arrived, so they are not acceptance evidence. Cloudflare audit remains read-only.

PR #434 remains draft, with no independent review. The bridge lock remains pinned to the unmerged #424 source candidate and has not been advanced to #434 or any unmerged branch. This status is an audit snapshot only; refresh the Backend source pin after independent review and actual merge of the accepted dependency chain.


## 24. Backend PR #434 exact-credential hardening and latest validation — 2026-11-22

The latest Backend PR #434 head is `89e4663f330cb965f66db5614c41661ea037ffe2`. It remains directly based on #424 candidate `cc33913f0fd4e86669f7c717e12b2503990e6d88`; a fresh Git comparison reports 21 commits ahead, 0 behind, with #424 itself as the merge base. PR #434 is still draft, mergeable, and has no independent review submissions.

The approval ledger now persists both the exact WebAuthn RP ID and credential identifier from the verified elevation token. PostgreSQL insert and final-quorum guards require the same active, user-verified, non-cloned credential and lock it through the decision transaction. The Admin Console requires the elevation subject to match the authenticated staff principal and verifies the immutable canonical payload digest before appending an approval. Regression tests now assert the exact credential evidence is persisted and reject a mismatched payload digest or a different authenticator.

The first full CI attempt after introducing the new credential columns exposed a real test-harness omission: the separate identity-registration PostgreSQL harness had not applied migration 061 and its fixture did not seed approver credentials. That harness now applies migration 061 twice to test idempotence, creates exact credential fixtures, and records credential-bound approval rows. The test suite now also asserts that the two exact credential IDs were persisted by the identity-review integration path. This correction is included in the current head; do not treat earlier cancelled or failed runs as final acceptance.

Backend CI run `44965415739` and workflow syntax validation run `44965411063` were in progress when this snapshot was written. The Cloudflare domain-routing audit run `44965415787` is read-only and in progress. A fresh all-green run against this exact head is still required.

The API bridge source lock remains intentionally pinned to the unmerged Backend #424 candidate and CDN #125 candidate. It has not been advanced to PR #434, and no moving branch name is used as an accepted dependency. Refresh the source lock only after independent security review and actual merge of the accepted Backend dependency chain, using the final merge commit SHA.

No PR was merged. No production deployment, DNS or route transfer, Worker deletion, staff permission change or staging-zone acceptance occurred. Staff invitations, role changes, revocations and permission changes remain disabled until a transactional two-person executor is implemented and independently accepted.


## 25. Additional Worker ownership detail from read-only Cloudflare audit — 2026-11-22

Cloudflare audit job `44965369931` succeeded in GET-only mode. It confirms that `testagram-heartbeat` owns the enabled production custom domain `heartbeat.testagram.site` in zone `testagram.site`, and the zone has a proxied AAAA record for that hostname. The Worker still carries `SUPABASE_HEARTBEAT_RPC_URL` and `SUPABASE_PUBLISHABLE_KEY` bindings. It has no reported Cron trigger, route or tail consumer in this inventory, but its custom-domain and DNS ownership prove it is live. Do not delete it or remove its hostname during the API gateway cleanup; it requires a separate native heartbeat replacement, health verification, exact domain transfer and separate retirement approval.

The unexplained Worker `xclone-9b4dz1-9b4dz1-8936-20260809` has no listed custom domain, route, Cron trigger, binding or tail consumer; latest deployment source is `dash_template` (2026-08-15). However, the audit reports `workers_dev=unknown`, so its public workers.dev endpoint status is not proven. Keep it out of all deletion allowlists until that endpoint and account-level service references are explicitly checked.

The same audit shows `testagram-web` has a `17 3 * * *` Cron trigger as well as the exact WebFinger route. The route-transfer workflow must transfer only the exact WebFinger route ID; it must not delete/redeploy `testagram-web` or remove its Cron trigger. The CDN Worker has its own active five-minute Cron and remains protected from cleanup.

No DNS, Worker, Pages, zone or account mutations occurred. This narrows the API cleanup scope but does not authorize any production cleanup or route transfer.


## 25. Backend PR #434 final candidate CI completed — 2026-11-22

Backend PR #434's current head is `4c7a5a74b5e9209f63dff4e0d6b4ee6439f3b10c`, directly descended from PR #424 candidate `cc33913f0fd4e86669f7c717e12b2503990e6d88`. Git comparison reports 22 commits ahead, 0 behind, with #424 as the exact merge base. Its changed files are limited to the approval-integrity migration, Admin Console decision path and regression coverage, PostgreSQL provisioning fixtures, self-hosted migration preflight/Compose wiring, migration harness and CI workflow.

Fresh Backend CI run `44965539075` completed successfully across all 15 jobs on the exact #434 head. Workflow syntax validation run `44965534370` also passed. The read-only Cloudflare domain-routing audit `44965539105` passed. The CI includes PostgreSQL dual-control and identity-registration integration, exact WebAuthn credential binding, mismatched payload-digest rejection, migration idempotence, Compose validation, browser WebAuthn, race detector, Vet, Build and runtime-boundary checks.

The exact WebAuthn RP ID and credential identifier are now persisted on each new approval record. The database trigger checks the same credential at insert and final quorum transition and locks it against concurrent revocation. The application binds the approval to the authenticated elevation subject and verifies the immutable canonical payload digest before recording. Historical unbound approval rows are not accepted into a new quorum; affected pending requests must expire and be re-requested.

**Acceptance remains pending:** PR #434 is still draft and has no independent review submission. It is not merged. PR #424 also remains open and requires its own independent review. The old #431/#432 branches must not be merged separately. The bridge source lock remains pinned to the unmerged #424 candidate, not #434; it must only move to the actual accepted merge commit after the dependency chain is independently reviewed and merged.

The latest Cloudflare inventory still shows no separate Testagram staging zone among the visible zones. `api.testagram.site` remains on `testagram-api` with legacy Supabase bindings; `testagram.site/.well-known/webfinger*` remains on `testagram-web`; `heartbeat.testagram.site` remains on `testagram-heartbeat`; the unexpected Worker remains provenance-unverified; and `testagram-cdn` retains its protected five-minute Cron. The audit was read-only. No production routing, DNS, Worker, Pages, staff permission or deployment mutation occurred.


## 26. Backend PR #434 full CI acceptance snapshot — 2026-11-22

Backend PR #434's stable candidate head is `4c7a5a74b5e9209f63dff4e0d6b4ee6439f3b10c`, directly based on PR #424 candidate `cc33913f0fd4e86669f7c717e12b2503990e6d88`. Git comparison confirms 22 commits ahead, 0 behind, with the #424 candidate as the merge base.

Fresh Backend CI run `44965539075` completed successfully across all 15 jobs on that exact head. This includes:
- Admin permissions and dual-control PostgreSQL integration, including concurrent approval-versus-credential-revocation serialization.
- Identity registration PostgreSQL migration/invariant integration, now applying migration 061 twice and seeding exact RP/credential-bound approver fixtures.
- Exact WebAuthn registration/assertion browser integration.
- Native staff WebAuthn credential, replay and counter tests.
- Go race detector, vet, build and vulnerability scan.
- Self-hosted Compose validation and all other PostgreSQL/MinIO integration jobs.

Cloudflare read-only audit `44965539105` and workflow syntax validation `44965534370` also succeeded. No production Cloudflare changes occurred.

PR #434 remains draft and has zero independent review submissions. Green CI is candidate evidence only; it is not a merge approval or production migration attestation. The source lock remains intentionally pinned to unmerged #424 candidate `cc33913f0fd4e86669f7c717e12b2503990e6d88`, not #434. Refresh it only after independent review and actual merge of the accepted dependency chain, using the final merge commit SHA. Staff invitations, role changes, revocations and permission changes remain disabled.


## Current execution reconciliation — 2026-11-22 03:55 UTC

This section is the current authoritative status and supersedes earlier historical snapshots in this document wherever they describe CDN PR #125 as unmerged or describe the old source pins as current.

### Immutable source pins

- Backend mainline remains `a793c55db8b5c258524bfef4b8872f5c6c1038e5`; Backend PR #424 remains an unmerged candidate at `cc33913f0fd4e86669f7c717e12b2503990e6d88`.
- CDN PR #125 is **merged** at `21a254e9f67dc7a8e55dca37151a6db532405e53`. The source lock and seven-organ registry now pin this exact merge commit as CDN mainline and no longer classify #125 as a candidate.
- Data Centre remains pinned to `ada6f26a289775720bb47a639242dbd868388055`; Flutter to `1f58971720c7a72139d56900a5895c49fa105639`; Algorithm to `3b6a54d5978f8dc33b853698366c0adc110f9614`; Federation to `3707d9a3f4e4222c23aecb8a97afbaeec45d3c5d`; API Control Plane mainline baseline to `201fd3335c737e7fe36ed34dfa1ec07b03c31047`.
- Backend #434 is the clean approval-integrity candidate at `2c74c4017ef0cc54a250e070c470d950a0df314e`, directly based on #424. Its exact-head Backend CI, workflow syntax and read-only Cloudflare audit passed. No independent review is recorded.
- Backend #435 is now based on the exact #434 head `2c74c4017ef0cc54a250e070c470d950a0df314e`; its current head is `1e165ae9d5ca2f4ebdf7a7b4b25b7294f43a2149`. Its Backend CI, Cloudflare audit and Knowledge Engine schema workflow are in progress. The earlier schema-only success on its prior head is not acceptance for this latest head.
- Do not merge #424, #434 or #435 without independent review and the required sequential checks. #435 must remain stacked on the exact accepted #434 revision.

### Flutter CI rerun

The latest recorded Flutter feature revision is `b3ed56d6aa2a4822d0687cdc4d32cfa98cbc7cf8`. The Cloudflare Pages build passed, but the Validate Flutter Client and Flutter Client CI jobs were cancelled before dependency resolution, analysis, tests or builds. Both jobs were explicitly rerun. The reruns were again cancelled while restoring the Flutter SDK cache (approximately 1.67 GB); no Dart analysis or Flutter test result was produced. This is an infrastructure/cache-stage cancellation, not a test failure and not a pass. The Flutter gate remains open.

### API Control Plane refresh

The API bridge branch now updates `contracts/sources.lock.json`, `contracts/registry/seven-organ-bridge.json`, `contracts/route-inventory/backend-public-routes.json` and this acceptance record. The CDN pin now identifies the merged #125 SHA; the Backend route-inventory explanatory source SHA now matches the pinned #424 candidate. The refreshed bridge head is `3e2e420b8c6d293b4e1552cb79a97e69d84f2a0a`. The preceding bridge CI passed on the prior head; no check result is yet recorded for this refreshed head. Keep PR #116 open until exact-head Node and Dart contract CI passes and the Backend dependency chain is reviewed and accepted.

### Staging and production

No separate Testagram staging Cloudflare zone or machine-verified staging attestation has been established. The merged CDN workflow is guarded but production-only; it must not be dispatched without the equivalent staging workflow and successful API, media, apex redirect, NodeInfo, WebFinger and actor/public-key probes. The last read-only inventory still identifies legacy production API/WebFinger routing and related Worker bindings. No production DNS, Worker, Pages, database, staff permission, feature flag or deployment mutation is authorized or evidenced by this reconciliation.



## Current authoritative execution state — 2026-11-22

This section supersedes all earlier status snapshots in this document where they conflict. Source pins are immutable and the API Control Plane source lock is authoritative.

### Exact source pins

- Backend candidate: PR #437, `93da847b74d2e874595d113deacbbcda3c283b3a`, stacked on Backend #435 head `1e165ae9d5ca2f4ebdf7a7b4b25b7294f43a2149`. The required merge order remains #424 → #434 → #435 → #437.
- Flutter candidate: PR #116, `5b49a549701a6a4f2fcf6f694db5f6384008e8ff`. This is the consolidated social/knowledge/profile-safety, deep-link and wallet candidate targeting main.
- Data Centre candidate: PR #115, `f3abef58743d27d7a8f62b15fae7e3f7509ee1ef`.
- Federation candidate: PR #53, `4d7c26861240fae0fc8a69872dc326b3e1b2bbff`.
- CDN mainline: PR #125 merged at `21a254e9f67dc7a8e55dca37151a6db532405e53`.
- Algorithm mainline: `3b6a54d5978f8dc33b853698366c0adc110f9614`; PR #29 is merged.
- The current source lock contains 176 Backend source paths and 60 Flutter source paths, plus the locked Data Centre, CDN, Federation and Algorithm paths. The latest source-tree comparison found no missing pinned paths.

### Backend profile and wallet work

- PR #437 adds authenticated `testagram.social.profile.resolve`; Backend enforces account activity, discoverability, accepted-follow visibility and mutual block restrictions before returning the canonical profile.
- M-Pesa idempotency keys are bound to the normalized phone, whole-KES amount and currency. Reuse with a different payload returns conflict.
- The Backend supports owner-scoped status recovery by the original idempotency key, including when a checkout ID was not returned to the client.
- The Flutter client persists the exact attempt before network dispatch and reuses the same key on ambiguous retries.
- Backend PR #437 is ready for independent review and remains stacked on #435. Its exact-head Backend CI run `44972023262` passed, as did the Knowledge Engine PostgreSQL schema and Cloudflare domain routing audit. The complete Go tests/race detector, vet, build, route/security checks and PostgreSQL integration matrix are green.
- The first exact-head attempt exposed a missing final newline in `wallet_mpesa.go`; this was corrected, and the final pinned head passed the full Backend CI.

### Flutter profile, deep-link and wallet work

- PR #116 consolidates the former #114 social/knowledge and profile-block work with the deep-link and wallet recovery changes. The earlier Flutter PRs #114 and #115 are closed as superseded.
- Profile blocking uses the verified Backend block endpoint. Reporting, muting and a full blocked-account management list are not exposed because corresponding complete Backend contracts have not been verified.
- Supported deep links are username profiles, UUID profiles and the wallet landing page. The wallet link is navigation-only; it cannot carry a payment instruction. Posts, notifications, threads and Federation activity links remain out of scope until their authorization contracts are implemented.
- Flutter PR #116 exact-head checks passed: Validate Flutter Client `44971162549`, Flutter Client CI `44971162674`, Cloudflare Pages build `44971162645`, and web-container build `44971162564`.
- Android App Links and iOS Universal Links remain unaccepted because this Flutter source repository has no Android/iOS runner projects, signing association files or verified warm-link delivery. The Dart parser and web build do not prove native links.

### API Control Plane and organ validation

- API Control Plane PR #116's latest code/source-lock revision `7fccbb7e8c61c5b2c48091a3e8393bacb7215829` passed API contract CI run `44971990433` (Node and Dart). Subsequent commits only update the acceptance document.
- The cross-repository suite now checks Backend profile resolution, block safety, allow-listed deep links, wallet idempotency binding, secure persistence-before-dispatch and the wallet-only navigation boundary.
- Data Centre PR #115 and Federation PR #53 have successful candidate CI runs. Both still require independent review; neither is merged.
- CDN PR #125 is merged. The Backend's CDN-origin PostgreSQL integration and read-only Cloudflare routing audit passed on the latest Backend feature validation.
- Algorithm is pinned to its merged mainline commit; the pinned commit has no direct workflow status recorded. The API bridge contract suite validates the integration contract but is not a substitute for live Algorithm staging tests.

### Reviews, staging and production

- No independent review submissions are recorded on Backend #424/#434/#435/#437, Flutter #116, API Control Plane #116, Data Centre #115 or Federation #53. None of these open candidates is approved for merge.
- No separate Testagram staging Cloudflare zone or machine-verified staging attestation has been established. Cross-organ staging acceptance remains open.
- The InstaBox deployment workflow's production deploy job was skipped for the pull request; the container workflow built without publishing on the PR event. No production DNS, Worker, Pages, database, staff permission or feature-flag mutation was performed by this continuation.
- M-Pesa B2C withdrawals remain unavailable. An STK Push is not settlement; only provider-verified callback/query plus a committed PostgreSQL ledger transaction may credit a wallet.
- Repository search across all seven organs found no retired identity provider or Xclone matches in the searched source and documentation.

### Remaining release gates

1. Complete Backend #437 exact-head CI, then independently review and merge #424 → #434 → #435 → #437 in order.
2. Complete independent review of Flutter #116, API Control Plane #116, Data Centre #115 and Federation #53.
3. Run signed Android/iOS deep-link tests after native runner projects and association files exist.
4. Run isolated staging tests for profile privacy/blocking, wallet idempotency/settlement, Backend ↔ Data Centre ↔ CDN media delivery, Federation signatures/actor discovery and Algorithm authorization/ranking.
5. Obtain staging attestation and explicit production release approval.

The platform is not declared fully integrated or production-ready.

## 27. Exact source-pin reconciliation — 2026-11-22 09:44 UTC

This section supersedes earlier candidate-pin snapshots where they conflict. The immutable values below are the current source-lock and seven-organ registry values at the time of this reconciliation. They are review candidates or mainline pins, not evidence of production acceptance.

| Organ | Exact immutable source pin | Current provenance and acceptance state |
|---|---|---|
| Backend | `7dbdfe65436e8b96becac664ce9b5269b85508d3` | Open draft PR #441 candidate; its API tests/static-check job was still in progress at this snapshot. Required dependency sequence is #424 → #434 → #435 → #437 → #439 → #441. PR #440 is validation-only and is not a merge candidate. |
| Flutter client | `b818e6c2c2ec2dd909eb001afb9c055ab562b9bd` | Open draft PR #120 candidate, stacked on #118 → #117 → #116. Build and image publication checks passed; Cloudflare Pages was still in progress at this snapshot. |
| Data Centre | `f3abef58743d27d7a8f62b15fae7e3f7509ee1ef` | Open draft PR #115 candidate; Go, Android and isolated encrypted restore checks passed. |
| CDN | `21a254e9f67dc7a8e55dca37151a6db532405e53` | Merged mainline after CDN PR #125. Its exact mainline source pin is not a candidate branch. |
| Federation | `4d7c26861240fae0fc8a69872dc326b3e1b2bbff` | Open draft PR #53 candidate; test and image checks passed. |
| Algorithm | `3b6a54d5978f8dc33b853698366c0adc110f9614` | Current mainline pin. The current main commit is documentation-only and has no check runs attached to this exact SHA; older successful runs are not attributed to it. |
| API Control Plane | `201fd3335c737e7fe36ed34dfa1ec07b03c31047` | Mainline governance baseline only; API Control Plane is build-time governance, not a runtime dependency. |

The Backend and Flutter candidate pins above are intentionally ahead of their respective mainline SHAs. They must remain identified as unmerged candidates and must not be described as deployed or accepted. Refresh candidate pins only when the corresponding source candidate changes; replace them with exact merge commit SHAs only after independent review and actual merge in the required dependency order.

At this snapshot, the read-only Flutter production probes on main SHA `1f58971720c7a72139d56900a5895c49fa105639` fail: production apex returns HTTP 200 instead of the required 308 redirect, NodeInfo discovery returns the Flutter HTML shell instead of JSON, and the real-account WebFinger endpoint returns HTTP 503. The TV catalogue monitor also receives HTTP 404 from the production API origin although the current Backend source registers the route. These are live routing/deployment acceptance failures; no DNS, Worker, Pages, VPS or production deployment mutation is authorized by this record.

The API Control Plane locked-acceptance audit checks every immutable source pin against this document. This exact-pin section is retained as a regression fixture so a source-lock change cannot silently leave the acceptance record stale. Historical status sections above are preserved as audit evidence; this section is the latest reconciliation only.


## Exact source-pin refresh — 2026-11-22

The six runtime source pins below are the current immutable revisions in `contracts/sources.lock.json`. Candidate PRs remain open/unmerged and are not accepted production dependencies until sequential independent review, merge and live acceptance.

| Runtime organ | Exact source SHA | Candidate status |
|---|---|---|
| Backend | `2c76af240289931dab390360d107d1df2adddb2e` | PR #441, stacked on #439 → #437 → #435 → #434 → #424; draft, unmerged |
| Flutter client | `b818e6c2c2ec2dd909eb001afb9c055ab562b9bd` | PR #120, stacked on #118 → #117 → #116; draft, unmerged |
| Data Centre | `f3abef58743d27d7a8f62b15fae7e3f7509ee1ef` | PR #115 candidate; unmerged |
| CDN | `21a254e9f67dc7a8e55dca37151a6db532405e53` | PR #125 merged; live routing acceptance remains separate |
| Federation | `4d7c26861240fae0fc8a69872dc326b3e1b2bbff` | PR #53 candidate; unmerged |
| Algorithm | `3b6a54d5978f8dc33b853698366c0adc110f9614` | Mainline pin |

Backend PR #440 is validation-only and must be closed, never merged. The API Control Plane remains build-time governance only and is not a runtime service or hop. No source pin implies deployment, production approval, provider durability or live end-to-end acceptance.


## Authoritative source-pin reconciliation after documentation merges — 2026-11-22

The following pins supersede earlier candidate snapshots above. Data Centre PR #115, Federation PRs #52/#53, API product architecture PR #117, and Flutter PR #121 have now been merged. The exact merge commits are recorded here; they do not imply production deployment or acceptance.

| Organ | Exact source SHA | State |
|---|---|---|
| Backend | `2c76af240289931dab390360d107d1df2adddb2e` | Open Backend PR #441 candidate; security stack #424 → #434 → #435 → #437 → #439 → #441 remains unmerged and requires independent review |
| Flutter client | `b818e6c2c2ec2dd909eb001afb9c055ab562b9bd` | Open Flutter PR #120 candidate; its mainline base now includes PR #121 merge `44d19f98808768750cfe5e590f8a451bf1cc404d` |
| Data Centre | `99edc3e096675f5c39ab6a9bd0050dcee30283a0` | Mainline after documentation contract PR #115 merge |
| CDN | `21a254e9f67dc7a8e55dca37151a6db532405e53` | Mainline after PR #125 merge |
| Federation | `0f25d853e5ea5ac546eb1d05847086d387eb2a1c` | Mainline after private bridge PR #53 and endpoint clarification PR #52 merges |
| Algorithm | `3b6a54d5978f8dc33b853698366c0adc110f9614` | Mainline; exact-head workflow evidence remains required |
| API Control Plane | `14e67fffb2150021d7b94bd8941f49ac0485d034` | Mainline governance-only after PR #117 merge; not a runtime service or hop |

Merge commits recorded during this consolidation: Flutter #121 `44d19f98808768750cfe5e590f8a451bf1cc404d`; Data Centre #115 `99edc3e096675f5c39ab6a9bd0050dcee30283a0`; Federation #52 `e8cf8f5013da52659b2d362ec3fc9a7a670f507a`; Federation #53 `0f25d853e5ea5ac546eb1d05847086d387eb2a1c`; API #117 `14e67fffb2150021d7b94bd8941f49ac0485d034`.

The API bridge source lock now pins the merged Data Centre and Federation commits, and its registry records the updated Flutter, Data Centre, Federation and API governance mainline heads. The Backend and Flutter candidate refs remain explicitly unmerged. Refresh them only after their dependency stacks are independently reviewed and accepted. No production auth cutover, deployment, DNS/Cloudflare route change, VPS lifecycle action, secret rotation, production data change or destructive migration is authorized by this reconciliation.


## Current exact source pin reconciliation — 2026-11-22

This block is the current source-lock authority and supersedes older candidate/mainline snapshots above where they conflict. Historical sections are retained as audit history.

| Runtime organ | Exact immutable source pin | Current provenance |
|---|---|---|
| Backend | `33844c9051b29e8b77ec4febc6c490e5dc404d2e` | Open PR #424 candidate; mainline conflict reconciliation and the communication/privacy, wallet and knowledge-engine stack are included through stacked PR #450. Exact-head CI passed, including the Cloudflare API edge secret-before-route deployment guard. |
| Flutter Client | `e8fa65f321ad700c9e5f04fef86cd5604da500b0` | Open PR #116 candidate; deep-link, social/knowledge, profile/wallet/monetization and messaging/calls stack included, synced with latest mainline auth/keepalive fixes. Exact-head CI passed on run `45006213049`, including the Android release-mode QA APK. |
| Data Centre | `99edc3e096675f5c39ab6a9bd0050dcee30283a0` | Current mainline; PR #115 merged. |
| CDN | `21a254e9f67dc7a8e55dca37151a6db532405e53` | Current mainline; PR #125 merged. |
| Federation | `0f25d853e5ea5ac546eb1d05847086d387eb2a1c` | Current mainline; PR #53 merged. |
| Algorithm | `3b6a54d5978f8dc33b853698366c0adc110f9614` | Current mainline. |

The API Control Plane governance mainline is `14e67fffb2150021d7b94bd8941f49ac0485d034`; bridge PR #116 passed full contract CI on exact head `d7cf494275ecd4a89037452efabf126096451404` (run `45006902417` on its parent; the final head change was documentation-only), including source checkout, route inventory, cross-organ contract, locked acceptance, native-auth residue and API edge ingress checks. It is ready for independent review, not merged.

PR #424 and PR #116 remain open candidate branches, not merged mainline. PR #450 and PR #123 are merged into those respective feature branches only. Data Centre #115 and Federation #53 are actual mainline merges. None of these source pins proves live deployment, production WebAuthn, media durability, Federation interoperability or coordinated disaster recovery.

The Backend production deployment is currently blocked by the missing GitHub production secret `TESTAGRAM_EDGE_PROXY_SHARED_TOKEN`. The deployment preflight fails before machine selection/start; no production deployment or DNS mutation occurred. Configure the same 64-character hexadecimal value used by the Cloudflare API Worker before retrying.


## 28. Exact source-pin and deployment reconciliation — 2026-11-22 15:50 UTC

This section is the latest source-pin and deployment reconciliation. It supersedes older candidate/mainline snapshots above wherever they conflict; historical evidence is retained for audit traceability.

| Organ | Exact current mainline SHA | State |
|---|---|---|
| Backend | `4c44c989d006a261ac06e4dcad4e30a8904e2cc8` | PR #424 merged; current mainline includes the reviewed native-auth and communication stack plus subsequent deployment repairs |
| Flutter Client | `03082cc7e2419dc3bac241fd12791043915ea760` | PR #116 merged; latest mainline passed Flutter analysis, unit/widget tests, Android debug and QA builds, web build and image smoke test |
| Data Centre | `99edc3e096675f5c39ab6a9bd0050dcee30283a0` | Current mainline; PR #115 merged |
| CDN | `21a254e9f67dc7a8e55dca37151a6db532405e53` | Current mainline; PR #125 merged |
| Algorithm | `3b6a54d5978f8dc33b853698366c0adc110f9614` | Current mainline; deployed runtime image is digest-pinned |
| Federation | `cbd9f2587f8d7ce0703c4123c9a2bd76bb51ca` | Current mainline; PR #53 merged |
| API Control Plane | `14e67fffb2150021d7b94bd8941f49ac0485d034` | Governance-only mainline; never a runtime service or hop |

### Verified existing InstaBox deployment

Backend production deployment run [45038404739](https://github.com/Trendyzima/Testagram-backend-/actions/runs/45038404739) completed successfully against the existing machine `testagramdb` (`m_agq4me2xgrgx5ge52ts437tqea`). It did not create a replacement machine or reset PostgreSQL/storage.

The run verified healthy Backend API, PostgreSQL, Flutter web, Go CDN, Algorithm, Federation API, Data Centre media/platform/worker/video/notification services and the Caddy edge. It also completed private B2/R2 write-read-delete probes, Backend/Federation directional credential acceptance/rejection checks, public API/CDN/Apex HTTPS health checks and private endpoint isolation. Federation delivery, inbox processing and public acceptance workers remain disabled pending G3.

### Remaining rollout and acceptance boundaries

- The Flutter web image built from current Flutter mainline after the successful Backend deployment. Its immutable digest is `sha256:58017cbd5a7266653dab0f7df1877d852dc13ee25aab71f26245eb5a60d85a61`; it passed registry pull and container smoke tests. It was not part of run 45038404739, which used the prior Flutter image. Backend PR #462 pins the new exact digest for a controlled in-place rollout; merge only after its exact-head checks pass.
- Flutter PR #125 updates the manual domain smoke to match the deliberate G3 fail-closed state. It does not change DNS, Worker routes or production services.
- Public NodeInfo/WebFinger remains HTTP 503 until G3 protocol acceptance passes. The apex root redirects ordinary web traffic to `www.testagram.site`.
- CDN Cloudflare Worker deployment and canonical hostname route reconciliation remain separate, explicitly gated production cutovers. Source CI and the successful VPS origin deployment do not prove that the public Cloudflare route transfer has occurred.
- The current API bridge refreshes Backend and Flutter source pins to exact current mainline commits and updates the Backend route inventory. Its Node/Dart contract CI must pass on the final exact head before merge.
- Native identity, WebAuthn staff enrollment, M-Pesa settlement, full media durability/restore, independent Federation interoperability, end-user device acceptance and coordinated disaster recovery remain separate G0-G7 gates.

**Release decision remains NOT ACCEPTED** until all required G0-G7 staging and production evidence is recorded. Healthy containers and a successful deployment workflow are not substitutes for those gates.

## Backend List-feed safety release — 2026-11-23

Backend mainline is pinned to `5d994277f7d77f60fed0a0b0627f254ecc2ec080`. The merged List-backed custom-feed filter is applied only when a valid, accessible `list_id` is requested; the ordinary global feed does not reference the optional Lists tables. The mainline deployment workflow passed, including Backend/Data Centre private media probes and public API/CDN/apex health checks. The deployment applied native identity migration inputs only; the existing-volume social-platform Lists migration remains separately backup-first and approval-gated. Therefore, this source/deployment record does not claim the Lists schema is live or custom feeds have passed authenticated production E2E.

## Exact source-pin reconciliation — 2026-11-24

This reconciliation supersedes earlier source-pin snapshots above where they conflict. The values below match the immutable six-runtime source pins in `contracts/sources.lock.json` and the current seven-organ bridge registry. They identify source trees only; they do not attest to deployment, production approval, or completion of G0–G7 acceptance.

| Runtime organ | Exact current mainline SHA |
|---|---|
| Backend | `b8cb751e25bfeab5ff5e15bbf72a1610b929a95b` (includes merged Backend PR #535) |
| Flutter client | `bddcdc25c05fb7d45e879faef97968daddef24cf` |
| Data Centre | `9785fd7d13e572319d60c7694ad1cabb8bcc81dd` |
| CDN | `e0a6e0fd22c934a5bfb6a0a4b9686f33e0fa5ab7` |
| Federation | `0f25d853e5ea5ac546eb1d05847086d387eb2a1c` |
| Algorithm | `da83f146b90cf852838fbacc96a5f4dae876e9d6` |

The Testagram API governance repository is pinned separately at mainline `f11a37d4d375e8f6c768411373b1b73fb2eb8c3d`; it remains build-time contract governance, not a runtime service or hop. The earlier provider-specific webhook route `POST /internal/mailjet/events` is historical and is not registered by current Backend mainline. The current Backend exposes native signed-DSN bounce ingress at `POST /internal/mail/bounce`, which is recorded as registered-only in the exact-source route inventory. Native direct-to-recipient-MX SMTP remains the sole outbound transport; no hosted-provider webhook or fallback is part of the active architecture. This source ownership statement does not imply live bounce delivery or production Gmail acceptance.


## 2026-11-25 notification, native mail and client deployment reconciliation

The notification, pinned-list and native-mail changes are now merged into Backend mainline. The Flutter notification integration and Cloudflare zone-discovery correction are merged into Flutter mainline. These exact source pins identify merged code, not full end-to-end production acceptance.

| Repository | Merged PRs | Current main commit |
|---|---|---|
| Backend | [#536](https://github.com/Trendyzima/Testagram-backend-/pull/536), [#537](https://github.com/Trendyzima/Testagram-backend-/pull/537), [#540](https://github.com/Trendyzima/Testagram-backend-/pull/540), [#542](https://github.com/Trendyzima/Testagram-backend-/pull/542), [#545](https://github.com/Trendyzima/Testagram-backend-/pull/545), [#544](https://github.com/Trendyzima/Testagram-backend-/pull/544), [#543](https://github.com/Trendyzima/Testagram-backend-/pull/543) | `bd7a5ce1ca59089f3ea57740fa83f4cdd30a0189` |
| Flutter client | [#145](https://github.com/Trendyzima/testagram-flutter-client-/pull/145), [#146](https://github.com/Trendyzima/testagram-flutter-client-/pull/146), [#150](https://github.com/Trendyzima/testagram-flutter-client-/pull/150), [#151](https://github.com/Trendyzima/testagram-flutter-client-/pull/151), [#152](https://github.com/Trendyzima/testagram-flutter-client-/pull/152) | `8ba79ffb45e142978f420652927d70f8ed8257cb` |

Backend #537 provides the canonical event ledger, inbox, idempotency, per-channel delivery rows, wallet event publication and authenticated SSE. Backend #540 adds owner-scoped pinned-list controls. Flutter #145/#146/#150 provide wallet deep links, pinned Home lists, and authenticated SSE resume/inbox refresh.

Backend #536 adds Testagram-owned SMTP delivery, DKIM signing, encrypted outbox, VERP return paths, native DSN/ARF bounce correlation and the Cloudflare inbound-only bounce Worker. Existing auth and explicitly opted-in social email flows enqueue into the native outbox; this removes the Mailjet/Resend outbound dependency. It does not yet mean Gmail/Outlook delivery, DNS authentication, PTR/rDNS, or bounce replay have passed live acceptance. The generic notification ledger's email delivery channel is also not yet a complete worker-to-provider lifecycle: wallet email preference and delivery dispatch still need explicit end-to-end integration and delivery-state correlation. FCM/APNs device registration, sender workers and real-device delivery remain outstanding.

Flutter production Pages workflow run [45609966694](https://github.com/Trendyzima/testagram-flutter-client-/actions/runs/45609966694) completed successfully on `e40c882e95bb781a90ebcea4e8768d855017a5d0` after PR #151 removed the redundant zone-ID variable by discovering the single active `testagram.site` zone with the existing token. The production deployment workflow reported success; this is CI/deployment evidence, not proof of every public user journey.

Backend mainline `91daae0cfe4d419bd0bd30974bb31b4f5a37bf10` includes merged message send/edit, private-attachment and call-room entropy hardening. Source merge does not prove the E2EE migration is applied in production or that live end-to-end acceptance has passed. At the time of this reconciliation, Backend CI and InstaBox deployment were still running. Do not claim the new native-mail runtime is deployed until those exact runs finish successfully and deployed service health is checked.

Canonical Cloudflare API/WebFinger routing remains a separate approval-gated cutover. Native mail still requires independent confirmation of stable outbound IPv4/PTR, TCP/25 to Gmail and Outlook, Cloudflare bounce routing and subaddressing, real inbox delivery with SPF/DKIM/DMARC, hard-bounce processing and duplicate replay suppression. The release decision remains NOT ACCEPTED until these live gates, push delivery, identity and the broader G0-G7 acceptance evidence are complete.

## 2026-11-27 private video service contract and staging gate

The six runtime source pins in `contracts/sources.lock.json` are synchronized to the exact current main branches as of this review: Backend `57d4d22b1647536d3bbca32cf9098b5f13aa3fb8`, Flutter `b6a34b85282aef83fc2a03e73a4e9e546f362049`, Data Centre `9b98822b6840a41e21401c54569bd6d89cccc0ca`, Federation `0f25d853e5ea5ac546eb1d05847086d387eb2a1c`, CDN `e0a6e0fd22c934a5bfb6a0a4b9686f33e0fa5ab7`, and Algorithm `3b6a54d5978f8dc33b853698366c0adc110f9614`. The API governance repository is not a seventh runtime service.

The public Backend contract remains the only client-facing video API. The Data Centre video contract in `contracts/upstream/datacentre/video-v1.openapi.yaml` describes the private Backend-to-video-service owner-delete operation; Flutter must never call the private listener or receive its origin. The Data Centre video service is reachable only over the isolated internal video network, with Caddy excluded.

### G4.1 — protected creator-video staging acceptance

Execution is manual and must use a disposable staging account/video. The acceptance runner must verify all of the following before cleanup:

1. Private and unpublished videos are denied to unauthorized viewers.
2. Upload processing reaches ready state and explicit publish changes visibility only after readiness.
3. The exact published staging video appears in the Flutter Android feed, starts native HLS playback, and seeks forward.
4. Multi-segment playback and byte-range requests work; invalid and expired playback tokens are rejected.
5. Deletion is rejected while upload/transcoding is active; owner deletion is idempotent and removes the video from Backend status/feed surfaces. Independently verify the Data Centre cleanup outbox reaches `done` and the original, HLS and poster trees are absent. A 204 response alone is not proof of physical media removal.
6. View/like idempotency and comment create/read round-trip behave through the public Backend routes.
7. The runner always deletes the disposable video, including on failure paths. Preserve redacted staging-side evidence for the outbox completion and filesystem absence checks; the isolated CI lease-recovery smoke is supporting evidence, not a substitute for staging acceptance.

Flutter PR #164 is merged at b6a34b85282aef83fc2a03e73a4e9e546f362049. Creator video deletion is now exposed in the Flutter creator screen after terminal processing states, uses the public Backend owner-delete route, confirms irreversible deletion, and treats HTTP 204 as a valid empty success response. Its Dart analysis, unit/widget tests, Android debug/unsigned release builds and Flutter web build passed. This is source/CI evidence, not protected staging video acceptance or production deployment.

**Acceptance status: NOT RUN / NOT ACCEPTED.** Source CI, merged PRs and contract validation do not prove staging execution. No production deployment, DNS change, secret change, or production-data mutation is authorized by this gate.


## Creator video library source-pin refresh — 2026-11-27

The following immutable mainline revisions supersede the older source pins recorded in the historical acceptance sections above. The six runtime source pins in `contracts/sources.lock.json` and the seven-organ bridge registry now use these exact revisions:

- Backend: `387b3d4359d180ec893b5261fcb2e9edc6c77643` — merged PR #572, authenticated owner-scoped creator-video list proxy.
- Data Centre: `1c148c84c25b4fda2c0fcd2b2eb0f8d8d5b3ef12` — merged PR #130, native-session validated owner-scoped video listing.
- Flutter Client: `69afaa8cdd47db5952c77065bc5369354458fd25` — merged PR #165, creator video library UI and authenticated Backend API client.

The matching contracts define Backend `GET /api/video/uploads` and private Data Centre `GET /v1/videos`. Owner identity is derived from the validated native session, not a caller-supplied account ID. Flutter calls only the canonical Backend public API.

Validation evidence: Flutter PR #165's four CI/build workflows passed and its Cloudflare Pages preview deployed; Backend PR #572's Go CI/security/schema/stack checks passed; Data Centre PR #130's race/vet/build, isolated restore, video runtime smoke and Android debug build passed. Backend PR #572's deployment validation passed but production deployment jobs were skipped. Live staging and production acceptance remain separate gates.


The 2026-11-27 source baseline includes Backend PR #578 (distinct API/CDN/B2/R2 staging origins) and Data Centre PR #134 (distinct B2/R2 provider origins and CI path coverage). These harden acceptance guards but do not replace manual live provider lifecycle runs.


## Backend native identity readiness source-pin refresh — 2026-11-27

Backend PR #579 is merged into Backend main at `c12e98c8d6aa043b5acbfae08ce593e0a9077435`. The immutable Backend source pin, seven-organ bridge registry and public-route inventory are refreshed to this exact commit. Post-merge Backend CI and self-hosted stack validation passed. The InstaBox workflow completed validation-only checks; no production deployment was performed. Native-auth staging acceptance remains gated on the protected staging environment and real approved staff credentials; this source-pin refresh does not imply live identity registration or production acceptance.


**2026-11-28 Data Centre acceptance repair:** PR #141 merged as `8039b4a223c8c96688d6c47cddbc83ead481986d`. The merged change wires the dedicated B2 identity-evidence access key and secret into the private media container and adds deterministic legacy-reverification fixtures to the provider acceptance workflow. The PR's current Android, Go and isolated encrypted database restore jobs passed. This is CI evidence only; it does not prove real bucket credentials, live B2 object lifecycle, historical object purge, or production deployment.

## 29. Identity-independent ordinary account access — 2026-11-28

This is the current policy for all seven organs and supersedes earlier historical statements that described public registration as identity-review-gated. Those statements remain only as historical audit records.

- **Public signup:** `POST /api/auth/signup` accepts email, username, password, Terms acceptance, Privacy acceptance and an age self-declaration. It creates a pending native account and queues email verification.
- **Login:** `POST /api/auth/login` requires the correct password, verified email, a canonical enabled account and a valid native session. Email verification is required; government identity verification is not.
- **Explicitly forbidden prerequisites:** government ID, ID number, selfie, identity evidence, identity review, identity approval, identity-evidence bucket, identity-evidence service token, identity schema readiness or identity provisioning ledger state.
- **Backend regression:** PR #607 removed optional reads of `testagram_identity.native_registration_provisioning` from session creation, refresh, access-token validation and native-auth readiness. PR #610 scoped identity-approval error copy to protected capabilities and explicitly states that basic Testagram account access does not require identity review. Canonical `testagram_auth.identities.disabled_at` remains enforced. The identity-evidence retention worker starts only when its optional storage client is configured.
- **Data Centre isolation:** the identity-evidence API token and dedicated bucket credentials default empty; routes remain inaccessible and identity-evidence outbox work remains unselected while the capability is disabled. Ordinary media has separate feature gates.
- **Other organs:** CDN does not inspect identity evidence; Algorithm does not use identity assurance for ordinary account eligibility or ranking; Federation never creates or authenticates local accounts; Flutter keeps identity application UI outside ordinary signup; the API Control Plane is governance-only and runs contract/regression guards.

Merged source changes: Flutter #168; Backend #606, #607 and #610; Data Centre #142; CDN #131; Algorithm #34; Federation #55; API Control Plane #175 and #176. API PR #177 adds the deployment and cross-organ regression checks. The API source lock and route inventory use the exact six current mainline SHAs listed in section 2.

**Production acceptance is still separate.** Green source CI does not prove that these exact images are deployed, that real signup mail reaches an inbox, that the user can verify and log in on production, or that web/mobile builds have passed a live device journey. No production deployment is claimed by this source-policy update.

**2026-11-28 Backend identity-independence pin refresh:** Backend PR #609 clarified that missing/unavailable optional identity-evidence storage fails closed only for identity-assurance endpoints and never for ordinary signup, email verification, login or sessions. Backend PR #610 clarified that identity approval errors apply only to protected capabilities and do not imply a basic account-access requirement. The current Backend source pin is `89fd2201a6848d891cf3e6615f49447df254b4c4`. This is a source/documentation update, not a production deployment or live mailbox acceptance attestation.


## Backend legal-acceptance gate and release provenance — 2026-11-28

Backend PR #620 is merged into Backend main at `75b462362544a4968528a81f3917551bac3f385d`. The seven-organ bridge registry, immutable Backend source lock and Backend public-route inventory are synchronized to that exact merge commit. Backend CI, PostgreSQL integration, security checks, container publishing, self-hosted stack validation and workflow syntax checks passed for the PR head. The associated InstaBox workflow ran validation-only: deployment, native-mail network diagnostic and production signup verification jobs were skipped. The public `/health` and `/healthz` endpoints currently return healthy status but expose no build revision in the observed response. Therefore production revision parity, external mailbox delivery, real registration, email verification and login remain NOT ACCEPTED pending an explicitly approved deployment and controlled mailbox test.


The 2026-11-29 reconciliation also adds the newly introduced Backend Gmail-egress regression test and Flutter signup-readiness policy script to the checked source-path inventory. The API control-plane registry now records the merged identity-independent signup policy and the Gmail-first release gate. This governance update is source evidence only; it does not run the InstaBox diagnostic, perform the canonical Cloudflare API-route transfer, deploy production, or prove Gmail delivery.


## G8 — InstaBox event-driven wake and cross-organ recovery

**Purpose:** a genuine inbound activity must reach an always-available edge, wake the exact approved InstaBox machine when it is legitimately idle-paused, wait for both provider runtime and private Backend/PostgreSQL readiness, then safely resume the user's operation. The machine being awake is not by itself proof that Testagram is ready.

**Canonical contract:** `contracts/operations/instabox-wake-recovery-v1.json`. This contract governs all six runtime repositories; the seventh repository (`testagram-api`) validates it at build/release time only and must never become a runtime gateway.

- **Flutter Client:** every supported safe-read path uses bounded retry behavior and honors Retry-After. A `ready` marker is not permission to replay a mutation. Preserve the exact user-confirmed payload and idempotency key for reconciliation.
- **Backend:** the API gateway delegates to the canonical `testagram-cdn` Worker through a Cloudflare service binding, preserving the API-origin capability token and recovery response headers. It must not maintain a second provider lifecycle coordinator. The CDN Worker is the sole provider wake/DO owner for all public hosts. Require exact provider machine identity, durable per-machine coordination, provider runtime readiness and separately authenticated private application/PostgreSQL readiness. Retry GET/HEAD at most once; allow only the exact Backend-enforced idempotent `POST /api/social/posts` exception with the same non-empty key and payload. Never automatically replay other writes.
- **CDN:** every configured public origin entry point (API, media, apex and WWW where routed through this edge) must share the same recovery semantics. A successful provider operation is not ready until the private Backend readiness capability confirms the database and application.
- **Data Centre:** private platform, storage, media and notification services do not hold provider lifecycle credentials and do not attempt to wake the machine themselves. Durable jobs/outboxes must survive process/container restarts, retain stable event identity, use leases and bounded retry, and acknowledge only after durable acceptance.
- **Federation:** signed inbox acceptance is persisted before HTTP 202. Outbox and delivery work retains stable activity/delivery IDs, lease ownership, bounded retries and dead-letter state. Federation workers do not call provider lifecycle APIs or acknowledge undurable work.
- **Algorithm:** remains private and stateless. Backend treats ranker unavailability as an optional dependency and uses its safe chronological fallback; ranking failure must never widen authorization or block account access.
- **Testagram API control plane:** validates the shared contract, registry references, immutable source pins and locked acceptance evidence. It is not a public proxy, wake relay or runtime dependency.

**Wire semantics:**
- `x-testagram-recovery: attempted` means recovery has not yet been proven ready. A retryable response must carry `Retry-After`. Clients may retry only safe GET/HEAD reads with bounded backoff.
- `x-testagram-recovery: ready` means provider runtime and private Backend/PostgreSQL readiness have both been independently confirmed. The original non-replayable request was not replayed. The caller must reconcile its outcome and, only if safe, retry with the exact original idempotency key and payload.
- A Backend-generated application 503 (identified by its service identity) is not automatically classified as a sleeping-machine failure.

**Required tests and live evidence:**
1. Place the machine into its supported idle-paused state, issue one real API read and verify exact machine wake, provider readiness, PostgreSQL/application readiness and one successful original-read retry.
2. Repeat through each configured public entry point: API, media, apex and WWW. Verify the actual Cloudflare route owner before attributing the result to a Worker. For media, apex and WWW, verify the exact target service readiness endpoint before the original read is replayed; API/PostgreSQL readiness alone is insufficient for those services.
3. Send concurrent first requests and prove one durable lifecycle operation/epoch is shared; duplicate provider events and repeated webhooks must not duplicate side effects.
4. Prove a provider-confirmed manual stop is not overridden, missing/invalid capabilities fail closed, provider rate limits/cooldowns preserve Retry-After, and the deliberate `x-testagram-service: testagram-federation-disabled` 503 does not trigger a machine wake.
5. Prove ambiguous POSTs (signup, login, logout, replies, comments, messages, ordinary wallet mutations, email, federation, bounce reports, webhooks and all other writes) are never automatically replayed. The complete edge write-replay allowlist contains exactly two entries: (a) POST /api/social/posts with a non-empty Backend-enforced idempotency key and the exact same payload/key on at most one retry; and (b) POST /api/wallet/mpesa/callback with the exact original payload on at most one retry, because Backend independently verifies the Safaricom STK result and serializes settlement by CheckoutRequestID under a PostgreSQL row lock. No other payment or wallet route is replayable. The ready marker must be understood by the client and reconciliation must preserve the original idempotency key.
6. Verify native direct-MX SMTP remains the active mail transport. A real signed DSN/complaint report must arrive through the dedicated bounce Worker, traverse the canonical api.testagram.site recovery edge to /internal/mail/bounce, wake the machine if needed, and never be replayed by the edge. Verify the bounce Worker retries after a ready marker and Backend token/report-hash idempotency suppresses duplicate processing. Verify the exact M-Pesa STK callback is replayed once after wake, with Backend Safaricom STK Query verification and CheckoutRequestID row-lock idempotency; verify all other wallet/payment writes remain non-replayable. The obsolete Cloudflare Email Sending Queue subscription must be disabled on the next operator-approved deployment; do not invent an event handler for a transport Testagram does not use.
7. Verify Federation inbox/outbox and Data Centre media/notification jobs survive a machine/container restart without losing leases, acknowledging undurable work or duplicating effects.
8. Stop the Algorithm service and verify Backend returns its safe chronological fallback without widening visibility or authorization.
9. Record deployed image digests, source SHAs, actual Cloudflare route ownership, machine ID, redacted readiness evidence, request IDs and test results. A source merge, unit test, Worker deployment or healthy liveness endpoint alone does not pass G8.

**Safety:** no artificial keep-alives, scheduled wake pings, client provider credentials, arbitrary write replay, manual-stop override, unverified route transfer or production deployment is authorized by this gate.

**Acceptance status: NOT ACCEPTED.** Source-level PRs and mocked tests are supporting evidence only. G8 passes only after the protected production/staging cold-start matrix is executed against the exact deployed revisions and all six runtime organs.

## Current exact source-pin reconciliation — 2026-11-30

This section supersedes all earlier source-pin tables and narrative snapshots above where they conflict. These six immutable revisions were read directly from the runtime repositories' current `main` refs and their tracked source paths were checked against the corresponding Git trees. The Testagram API repository remains build-time contract governance, not a seventh runtime service.

| Runtime organ | Current immutable mainline revision | Scope of latest source |
|---|---|---|
| Backend | `9a1a53cd27dfe18a5ffd3f887c86b1eda0689840` | Merged PR #663 aligns Federation worker-status checks with the three implemented runtime flags; native mail remains gated by direct-MX, DNS/PTR and bounce acceptance. |
| Flutter | `14fdfa152f2bc00e757fa3f3a9389c87f70af033` | Merged PR #177 adds authenticated encrypted push-device API client wiring; FCM/APNs provider delivery and real-device acceptance remain open. |
| Data Centre | `a253d9a9a92e69f1e61113a6ffc2c35e990e01c6` | Merged PR #150 removes the unsupported Federation outbox-poller environment variable; provider-object acceptance remains gated. |
| CDN | `0f902d05b6a169762b2fcb0fc0342019f684bec0` | Merged PR #147 makes private media monitoring fail closed when smoke configuration is absent; production host cutover remains unaccepted. |
| Federation | `02bec1f53f7202893d8bd32246f0537118e24026` | Canonical public origin and Backend-push topology documented; G3 route and workers remain gated. |
| Algorithm | `f00a303e4d86c2d96b6756e5fe6db40984b83370` | Merged PR #37 ensures feed-contract documentation changes trigger CI; stateless ranking remains private. |

The six runtime source inventories contain 514 tracked paths in total (Backend 275, Data Centre 72, CDN 23, Flutter 107, Federation 25, Algorithm 12); the latest API contract CI validates every declared path against its exact pinned commit. The API control plane is the seventh governance repository, but is intentionally not self-pinned: its `main` branch is authoritative and it is not a runtime hop.

The pin refresh updates source provenance only. It does not prove production Worker deployment, InstaBox cold-start recovery, public port retirement, email delivery, M-Pesa settlement, external Federation interoperability, media durability, or live-device acceptance. Those operations remain governed by their risk-specific acceptance evidence; their absence does not block routine implementation elsewhere.


**2026-11-29 Backend platform deployment source refresh:** Backend PR #647 merged at `3265deed069e546dd5fcdd89124f7f86c7124a38`. The exact source lock, bridge registry, route inventory and this acceptance record are updated to that merge SHA. Its PR CI passed, including self-hosted Compose validation and deployment script syntax/watchdog tests. The mainline push workflow is validation-only by design; the production deploy and native-mail network diagnostic require a separately confirmed `workflow_dispatch`. No live container token acceptance or production SMTP acceptance is inferred from the merge.


**2026-11-29 native-mail diagnostic workflow correction:** Backend PR #648 is merged at `3265deed069e546dd5fcdd89124f7f86c7124a38`. The diagnostic now persists the resolved non-secret InstaBox machine ID between steps. The prior failed diagnostic did not reach SMTP probing, so it cannot be used to infer outbound TCP/25 or STARTTLS status. The next explicit diagnostic must independently verify IPv4/PTR/A alignment, TCP/25 and certificate-verified STARTTLS to Gmail, Outlook and Yahoo before native email acceptance can advance.


**2026-11-29 Backend source-pin refresh (supersedes the previous Backend row and pin reconciliation):** Backend PR #649 merged at `62316789b64e252fbee2c09d48995dfd8b4448dd`. It fixes the InstaBox SMTP diagnostic step boundary by explicitly passing the machine ID resolved by the preceding inventory step into the remote diagnostic step. Exact-head Backend CI and workflow syntax checks passed. This closes the workflow's local unbound-variable defect; it does not establish public IPv4/PTR/TCP-25/STARTTLS, provider static-IP confirmation, production container token acceptance, or native mailbox delivery. Those remain live operational checks.


**2026-11-29 Backend deployment/mail separation refresh (supersedes the previous Backend source pin):** Backend PR #650 merged at `a75a260d463850c4f7e717b1efec34caf199b450`. Core Backend/Data Centre deployment no longer fails solely because native SMTP egress or DNS is not accepted. The deployment attempts the mail checks, but native mail DNS reconciliation and bounce activation occur only after the required checks pass; otherwise `TESTAGRAM_MAIL_DELIVERY_ENABLED=false` remains enforced while core services continue. Exact-head CI passed. This is not native email acceptance or live platform connection evidence. The G8 push gap remains: no Backend authenticated push-device lifecycle or push delivery worker, and Flutter has no FCM/APNs client integration in its current dependency manifest.


**2026-11-30 Backend source-pin reconciliation:** Backend main advanced 34 commits beyond the prior pinned revision. The control-plane pin now targets `f7f7f774f401c85621c9ab8013347372838baf20`, and the source inventory adds the six newly changed mail/exec implementation and regression-test paths. Backend PRs #654, #655, #656, #657, #658, #659 and #660 are recorded as merged. Backend CI, security, self-hosted validation, workflow validation and container publication passed on this revision; the InstaBox deployment, native-mail egress diagnostic and public signup acceptance jobs were skipped on the push-triggered run. The documented `cmd` request shape and shared Python transport are source-level corrections only; the provider's actual `/exec` acceptance remains unproven. The route inventory remains 152 operations because `cmd/api/main.go` did not change across this pin interval. No live deployment, SMTP send or production configuration change is implied.

### 2026-11-30 Data Centre source-pin addendum

The Data Centre mainline source pin is refreshed to `da224def84e39fe72ec5ed557b01c1cef6c2772c`. This commit makes the realtime ticket-signature tampering regression deterministic by always changing the final signature character. The API source lock and seven-organ bridge registry use this exact Data Centre mainline SHA. This is source provenance and CI evidence only; it does not imply a live Worker deployment or call interoperability acceptance.


## 2026-12-02 current-main source reconciliation

The immutable runtime source lock and seven-organ bridge are refreshed to the exact observed GitHub `main` commits below. This supersedes the older Backend and CDN pins in the 2026-12-01 baseline above; the other four runtime pins remain unchanged.

| Repository | Current observed main commit | Source reconciliation |
|---|---|---|
| Backend | `3f1ed2b744a825f1040667d8600f273610916d23` | Six commits after the previous pin, including automatic InstaBox wake recovery, machine-suspension monitoring, cross-account social IP limits, anonymous search/readiness fixes and moderation false-positive safeguards. Backend CI, Go security, self-hosted stack validation and container publication passed. |
| CDN | `a6db7fb9a9a51011d9af22fa94dcbaff41f7ced5` | One documentation commit clarifying per-request story-audience revalidation. CDN CI and capacity workflows passed. |
| Data Centre | `da224def84e39fe72ec5ed557b01c1cef6c2772c` | Unchanged. |
| Federation | `a4a8bb8c4c715fa02029d7ed85accfefef05236f` | Unchanged. |
| Algorithm | `f00a303e4d86c2d96b6756e5fe6db40984b83370` | Unchanged. |
| Flutter | `0dd2a22ba4c0a9cc7fdd179f7d083899f57f35b5` | Unchanged. |

The current Backend push workflow reports CI, Go security, self-hosted stack validation and container publication successful. Its deployment workflow completed with the deployment and production-verification jobs skipped by design; no live InstaBox deployment is claimed. The CDN CI and capacity workflows passed. All 299 Backend and 23 CDN paths in the immutable source inventory were checked against complete, non-truncated current Git trees and were present. Source pins establish provenance only; they do not prove live service deployment, DNS cutover, email receipt, story-audience authorization in production, or media-provider acceptance.


**2026-12-04 Backend integration update:** Backend PR #699 merged at `7edbd4bad4d7fc99abcaf029e901a263aece2aca` and PR #697 merged at `3f1ed2b744a825f1040667d8600f273610916d23`. The source lock and public-route inventory in this PR now pin the latter exact Backend mainline, promote the three prepublication moderation endpoints from candidate to contracted routes, and include the related migration/workflow/test source paths. Both Backend PRs passed their full PR validation suites, including PostgreSQL integration and fresh-database migration checks. This is source/CI evidence; production deployment, mailbox delivery and live user acceptance remain separate gates.


**2026-12-04 WebAuthn schema update:** Backend PR #706 merged at `3f1ed2b744a825f1040667d8600f273610916d23`. It creates the WebAuthn relying-party and credential-ID columns required by dual-control approval SQL and adds an idempotent existing-database repair migration. The Backend source lock now includes that migration. Social drafts, stories, moderation appeals and moderation actions remain explicitly registered-only in the route inventory until their dedicated OpenAPI/client contract work is complete.


## Current immutable runtime source pins — 2026-12-04

| Runtime repository | Exact mainline commit |
|---|---|
| Backend | `3f1ed2b744a825f1040667d8600f273610916d23` |
| Data Centre | `6b0257735c4fb23b8beb2e4ee60a1aa3fee52b08` |
| CDN | `336c30d18745b73d8e8329aaea4645e5c4366ff4` |
| Flutter client | `957874b0f579520f8ee0c2d3b3a02577938b7ea3` |
| Federation | `ebabc2535510a85636e359b023b27be8370f1d64` |
| Algorithm | `5db2a1c8bc901c52ef3d907d7ed2444593e1da25` |

These are immutable source references for the contract and integration checks. Open pull requests are not treated as merged runtime baselines. The API governance repository remains build-time only, not a runtime hop.


**2026-12-04 Data Centre source-pin reconciliation:** Data Centre main advanced to `6b0257735c4fb23b8beb2e4ee60a1aa3fee52b08` with the versioned private platform API write contract. Its current-head VPS CI run #3053 and native-mail ownership-boundary run #165 completed successfully. All 78 declared Data Centre source paths were checked against the complete, non-truncated Git tree for this exact commit; zero declared paths are missing. The immutable source lock now points to this commit. This is source and CI evidence only: it does not prove that the updated Data Centre image is deployed on InstaBox or that live Backend-to-Data-Centre requests have passed production acceptance.
