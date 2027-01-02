# TESTAGRAM-API — canonical contracts and compatibility authority

## Purpose in the Testagram ecosystem

The canonical contract authority: versioned OpenAPI, JSON Schemas, event and route contracts, generated SDKs, compatibility policy, source pins and cross-repository integration checks. It defines the reviewed API boundary for exactly ten authoritative repositories, including federated-content, with Main as the sole runtime. Data Centre is auxiliary read-only conformance support outside the ten.

**Boundary:** It hosts no product runtime and cannot independently change production behavior. Main implements the contracts; clients and workers consume them.


## Tiered public-feed cache contract

- [Public feed Workers Cache v1](contracts/cache/public-feed-workers-cache-v1.json) defines canonical page eligibility, a 60-second generation-keyed Worker Cache API TTL, browser-cache bypass, privacy exclusions and correct Worker request accounting. Worker Cache API hits still invoke the Worker and are not shared-edge bypass evidence. Main remains the only runtime authority.

## Shared-cache contract

- [Shared public aggregate cache v1](contracts/cache/shared-public-aggregate-cache-v1.json) defines safe cache keys, TTLs, viewer-specific overlays, privacy exclusions and quota accounting. Main remains the sole production cache runtime; this contract does not authorize CDN, VPS or GitHub Actions to become an additional runtime or live invalidation bus.


## Bounded D1 continuity contract

- [D1 journal and continuity OpenAPI](contracts/internal/openapi/d1-journal-v1.yaml) defines the private Main-to-Instabox protocol: idempotent reaction state, owner-verified Blogger reconciliation, owner-scoped Blogger sync references, quota signals and short-lived public-only feed snapshots.
- [Main-owned authentication and session continuity v1](contracts/auth-session-continuity-main-v1.md) defines the single Main `users.id` identity authority, email/Google sign-in separation, atomic refresh rotation, session-family revocation and the shared canonical owner boundary for both Blogger synchronization routes.
- Journal and video-ingest requests use separate Cloudflare Access service-token pairs, timestamp, one-use nonce and HMAC-SHA256 signatures over the canonical method, exact path and exact request-body digest. The D1 journal remains disabled until its private ingress and replay/idempotency gates are verified; no HMAC key is committed or rotated here.
- Main remains the only authority for identity, Blogger ownership, privacy, canonical post retrieval and D1 writes. VPS storage is limited to bounded, allowlisted continuity records and temporary video metadata staging; public snapshot endpoints remain disabled until separately approved. It is never a database mirror or authorization authority.


## Direct Blogger receipt reconciliation

After Route 2 publishes directly to Blogger, the client calls authenticated POST /api/posts/direct-reconcile with only the numeric blog ID, numeric Blogger post ID and the same operation key. Main verifies that the D1 publication operation belongs to the current member and blog, rechecks writable ownership, fetches the exact Blogger post through its own linked OAuth grant, verifies customMetaData.blueskiPublishKey and published state, then commits the canonical publication receipt and feed-index rows.

The endpoint accepts no Blogger token, post body or arbitrary URL. A temporary reconciliation failure does not undo a confirmed Blogger publication; the client reports reconciliation pending and WebSub/feed sync can complete it later. The request and response are defined in [direct receipt reconciliation OpenAPI](contracts/internal/openapi/direct-blogger-publish-reconcile-v1.yaml).

## Owner-only linked Blogger identity

The authenticated GET /api/me response exposes the linked Blogger identity binding needed by direct Route 2:
- bloggerOnboarding.googleSubject is returned only after google_identity_verified_at is present.
- bloggerOnboarding.googleEmail is the verified linked Google email under the same condition.
- The response never contains OAuth access tokens, refresh tokens, client secrets or raw credential records.
- Clients compare a fresh Google identity assertion against this owner-scoped binding before requesting a direct Blogger access token.

The contract is defined in [linked Blogger identity schema](contracts/schemas/linked-blogger-identity-v1.schema.json).

## Active-active Blogger publishing routes

- [Hybrid Blogger publishing relay OpenAPI](contracts/internal/openapi/vps-blogger-publish-v1.yaml) defines Route 1: Cloudflare Main verifies the member and member-owned blog, then sends a signed, bounded one-shot publish request through the Instabox VPS to Blogger.
- [Hybrid Blogger publish request schema](contracts/schemas/vps-blogger-publish-request-v1.schema.json) and [response schema](contracts/schemas/vps-blogger-publish-response-v1.schema.json) define the internal relay envelope and minimal result. The short-lived Blogger access token and post body are memory-only on the VPS and must never enter disk, spool, logs or durable telemetry.
- Route 2 is the direct browser/mobile-client-to-Blogger API path. Both routes share Blogger customMetaData.blueskiPublishKey and the same idempotency key. Main remains the canonical identity, authorization, D1 receipt and community-feed authority.
- Route 2 may take over only after a definitive hybrid admission/routing failure before Blogger was contacted. An ambiguous hybrid outcome must be reconciled before another insert. Blogger-provider quotas are shared by both routes and cannot be bypassed by transport switching.
- The VPS relay does not authenticate members, choose blogs, write D1 or become a general backend. It is disabled unless BLOGGER_PUBLISH_RELAY_ENABLED=true and its three dedicated publish credentials are configured. Its private request is protected by the dedicated Cloudflare Access service token plus timestamp, one-use nonce and HMAC-SHA256 body binding.

## Webhook event contracts

- [Federation webhook v1](contracts/events/federation-webhook-v1.schema.json) covers ActivityPub lifecycle notifications.
- [Platform service webhook v1](contracts/events/platform-service-webhook-v1.schema.json) covers the ten integrated service organs through one strict, metadata-only event envelope.
- [Delivery and security contract](docs/PLATFORM_SERVICE_WEBHOOK_CONTRACT_V1.md) defines per-consumer signing keys, durable outbox semantics, acknowledgements, retries, replay protection and privacy boundaries.

These internal event contracts do not replace standard ActivityPub delivery or the separate GitHub repository webhook control plane. Production endpoint activation remains separately gated.

## Testagram's authoritative ten-repository architecture (owner-approved)

Canonical machine-readable ownership: [ten-repository-architecture.json](contracts/registry/ten-repository-architecture.json) (ten authoritative repositories; Data Centre is auxiliary and outside the ten). Video candidate contract: [VPS_VIDEO_INGEST_CONTRACT_V1.md](docs/VPS_VIDEO_INGEST_CONTRACT_V1.md).

The source lock pins nine peer repositories plus this API control-plane repository. `federated-content` is the tenth authoritative organ. Data Centre may supply auxiliary read-only lifecycle/recovery conformance fixtures but is outside the authoritative registry, source-lock peer set and ten-node receiver count. This greenfield scope supersedes older six-, seven- and eight-repository documents; historical files remain audit records, not current architecture.

| Repository | Responsibility | Runtime boundary |
|---|---|---|
| blogger-and-GitHub- | Main webapp, sole production API, identity, authorization, D1 video catalogue, feeds, Blogger integration and releases | Sole product runtime |
| testagram-flutter-client- | Android/mobile UX, device media selection, native playback and client state | Client only; consumes Main APIs |
| testagram-api | Versioned API contracts, event schemas, OpenAPI, SDKs and compatibility rules | Contract authority; no runtime |
| actions-rank | Cross-repository CI, resource-policy checks and offline ranking evaluation; no production ingestion authority | GitHub Actions control plane |
| federation | ActivityPub/WebFinger protocol primitives and serialization | Library; Main owns execution and identity |
| cdn- | Media-origin compatibility, HTTP range, cache and playback conformance tests | Compatibility tooling; no canonical media store |
| the-algorithm | Deterministic ranking logic, research and offline evaluation | No independent public ranking runtime |
| communitynotes | Community context/notes methodology, scoring research and offline evaluation | Main owns notes and moderation state |
| Testagram-backend- | Optional bounded Blogger video-feed metadata staging and signed hybrid Blogger publishing relay; archived standalone Go/PostgreSQL services are not part of the new platform | Optional bounded VPS worker; not a second product backend |

### Unified video ingestion and delivery

The optional worker in repository nine is a private HTTP service that fetches the fixed public Blogger Atom feed for a numeric blog ID and exposes the separate signed hybrid publishing relay described above. Main dispatches signed jobs; the worker does not call Main's old `/api/internal/video-discovery/*` routes.

1. Main is authoritative for member identity, Google/Blogger grants, connected blog IDs, ownership, public visibility, D1 candidate admission, the durable video catalogue, feed APIs and deployment.
2. Main dispatches at most one job per scheduled invocation, with a six-jobs-per-hour global budget and a 30-minute per-blog cooldown. The worker fetches only `https://www.blogger.com/feeds/{blog_id}/posts/default`, rejects redirects, and returns at most 20 untrusted post-metadata candidates.
3. Main receives the manifest over Cloudflare Access plus HMAC-SHA256 authentication, independently verifies connected-blog ownership and visibility, re-fetches the exact Blogger post through the member-owned grant, and validates its LIVE/public state and native video markup.
4. Main writes accepted metadata into its bounded D1 candidate queue and acknowledges the exact worker job with authenticated `DELETE /v1/jobs/{job_id}` only after durable queueing. Worker scratch manifests expire within four hours and are deleted earlier after acknowledgment.
5. The worker downloads zero video bytes, stores no OAuth credentials, has no PostgreSQL or product database, and cannot serve public APIs or playback. Blogger remains the member-owned canonical binary host; D1 stores verified metadata and pagination state only.
6. The webapp and Flutter consume Main's public video/feed APIs. CDN and Flutter tests verify byte-range playback, seeking, buffering and Blogger's native video.g player.
7. Federation carries eligible public activity references without copying media. Ranking can reorder only Main-authorized candidate IDs. Community Notes adds separately attributed context and never silently edits source posts.
8. If the worker is stopped or unavailable, previously indexed feed entries remain available; Main's own scheduled Blogger synchronization continues independently. New optional-worker discovery is deferred without blocking feed reads or playback.

### VPS worker resource and lifecycle policy

- The only permitted VPS workload is `cmd/video-feed-ingest` in repository nine, including its narrow `/v1/publish` handler. Do not deploy the retired general-purpose Go API, PostgreSQL, MinIO, identity/session, notification or federation services.
- Main limits dispatch to six jobs per hour globally and a 30-minute per-blog cooldown. The worker limits itself to 12 feed fetches per hour, one concurrent fetch and a 15-minute per-blog cooldown.
- Bound request bodies to 16 KiB, Blogger feed responses to 2 MiB, manifests to 256 KiB, candidates to 20, spool to 10 MiB/100 files and retention to four hours maximum.
- Use a private Cloudflare Access/Tunnel origin, HMAC-signed requests, nonce replay protection, loopback-only host ingress, non-root container, read-only root, dropped capabilities, CPU/RAM/PID limits and quota-controlled scratch storage.
- Main's D1 candidate queue is the acknowledgment boundary. If capacity is exhausted, Main must not delete the unqueued worker manifest. The worker removes acknowledged manifests immediately and cleans expired scratch data every 15 minutes.
- Keep HMAC and Cloudflare Access credentials in approved server-side secret stores. Never put secrets, Google grants or user credentials in client code, image layers, logs or committed files.
- The worker is optional. Do not use keepalive traffic or an always-on general-purpose backend; if the worker is unavailable, Main continues serving verified D1 data and defers new optional ingestion.

### Integration acceptance

Prove HMAC and Access authentication, nonce replay rejection, fixed-origin Blogger fetch and redirect rejection, request/feed/manifest bounds, rate limits, spool quota and expiry, exact D1 acknowledgment deletion, Main-side ownership/privacy/post revalidation, fallback while the VPS is stopped, and Blogger-native playback. A green repository build alone is not system acceptance.

---

# Testagram Central API

This repository is the **central API contract and integration control plane** for the exact ten authoritative Testagram repositories, including federated-content. Data Centre is auxiliary conformance support outside the ten. It owns the canonical API catalogue, OpenAPI contracts, internal service interfaces, schemas, route maturity, SDKs, versioning and compatibility gates. It is not a product API runtime, gateway, database, VPS service, media store or deployment target.

See [Central API Governance](docs/API_CENTRAL_GOVERNANCE.md) and the machine-readable [API governance registry](contracts/registry/api-governance.json). The only production API runtime remains the Main Cloudflare Worker at `https://api.blueski.top`.

## Historical six-repository baseline (superseded by the authoritative ten-repository architecture)

The archived six-repository ownership map is [six-repository-architecture.json](contracts/registry/six-repository-architecture.json); it is retained for historical audit only and is not the current roster.

| Repository | Responsibility |
|---|---|
| [Main Testagram](https://github.com/Trendyzima/blogger-and-GitHub-) | Sole product runtime: Cloudflare Worker/Pages, authentication, APIs, publishing, feeds and media orchestration |
| [Flutter Client](https://github.com/Trendyzima/testagram-flutter-client-) | Native UI and native Blogger video player; calls Main |
| [Actions Rank](https://github.com/Trendyzima/actions-rank) | Ranking contracts, evaluation and CI only |
| [Testagram API](https://github.com/Trendyzima/testagram-api) | Central source of truth for all public/internal API contracts, schemas, route inventory, SDKs, versioning and cross-repository compatibility; no runtime |
| [Federation](https://github.com/Trendyzima/federation) | ActivityPub/WebFinger protocol library used through Main |
| [CDN](https://github.com/Trendyzima/cdn-) | Compatibility/delivery tooling only; not a canonical public media store or separate video runtime |

There is no always-on VPS runtime, standalone Go Backend, Data Centre video service, HLS/DASH video runtime or separate production gateway in the approved architecture. An optional, temporary InstaBox machine may run only the bounded metadata-only Blogger video-discovery worker defined by the API contract; it is not a product runtime, database, public API or media host. GitHub Actions is the build/deploy control plane; Cloudflare Workers and Pages host Main.

## Main-owned authentication contract

- Google OIDC remains available for web and mobile sign-in; Blogger authorization is a separate optional connection.
- Main also owns the email/password lifecycle: registration, login, email verification and resend, password reset, web/mobile sessions and revocation.
- Email/password registration requires 18+ confirmation and versioned Terms/Privacy acceptance. New accounts remain pending until email ownership is verified.
- Passwords are stored only as salted PBKDF2-HMAC-SHA256 hashes. Verification/reset capabilities are stored as hashes, expire, are single-use and are rate-limited.
- Password reset revokes existing web and mobile sessions. A verified Google identity with the same email links to the existing member instead of creating a duplicate.
- Email/password remains disabled until the Testagram sender domain is verified and the Main Worker has its transactional mail secret. Google OIDC remains available independently.
- Mobile clients send `X-Testagram-Client: mobile` to the email/password login route and receive Main's opaque access/rotating-refresh token pair.
- The app callback remains fixed to `testagram://oauth/callback`; Google state and S256 PKCE bind the browser transaction.
- Main issues a hashed, single-use Google authorization code valid for 90 seconds. Mobile access tokens expire after 15 minutes; refresh tokens are opaque, hashed at rest, rotated on use and valid for 30 days.
- Reuse of a consumed refresh token revokes the entire mobile session. Logout revokes the session and all its refresh tokens.
- Flutter stores only the refresh token in OS secure storage; access tokens remain in memory. Google provider tokens never enter the app.
- Optional protected-capability identity review is separate and does not gate ordinary account creation, email verification, login or session refresh.

## Media and player contract

- Blogger is the canonical binary host for all public Testagram-authored photos and videos.
- Each member publishes through their own connected Blogger blog. Testagram never substitutes a central platform blog.
- Main verifies ownership, provider acceptance, integrity, visibility and exact post synchronization before public feed visibility.
- GET /api/public/videos is the only public Testagram video inventory.
- Direct Blogger-hosted media files play through Testagram's native HTMLMediaElement and Flutter video_player.
- Signed Blogger video.g URLs remain in Blogger's native player.
- YouTube and Vimeo are not upload targets, playback providers, fallback players or required dependencies.
- Federation distributes activities and public references; it does not copy media bytes.
- Private attachments are a separate encrypted/recipient-authorized path. Do not enable them until encryption and access-control acceptance is verified.

The active OpenAPI and route inventory intentionally omit the retired /api/video/* creator/HLS service routes. Historical upstream schemas and the old services registry are retained only as source-audit records; they are not deployment instructions or production service discovery.

## Repository layout

- contracts/openapi/ — public Main API OpenAPI specification.
- contracts/internal/openapi/ — private contract snapshots; historical Federation service snapshots are not active runtime APIs.
- contracts/protocols/ — active protocol APIs served by Main, including ActivityPub/WebFinger.
- contracts/route-inventory/ — source-audited route inventory for Main.
- contracts/registry/ten-repository-architecture.json — canonical ten-organ ownership and runtime invariants.
- contracts/registry/six-repository-media-authority.json — historical media-authority snapshot; the nine-repository registry and current Blogger ownership contract take precedence.
- contracts/sources.lock.json — immutable source pins for cross-repository validation.
- packages/typescript/ and packages/dart/ — generated/typed client foundations.
- scripts/ — contract source checkout, schema and route validation.
- .github/workflows/ — GitHub Actions CI only.

## Development and validation

Install Node.js and run:

```sh
npm ci
npm run check
```

The check validates OpenAPI, SDK types, tests, ten-organ ownership, source pins and route-contract parity. `verify:main-worker` is the producer-side gate and requires a checkout of the candidate Main Worker source. Dart SDK validation runs in the dedicated CI job.

The source checkout is pinned by immutable commit SHA. Producer CI must check out this repository at that exact revision and run `npm run audit:ten-repository` plus `TESTAGRAM_MAIN_WORKER_SOURCE=../worker/index.ts npm run verify:main-worker`. This validates that the candidate Main Worker implements every contracted route. Never replace immutable pins with a floating branch name.

## API governance boundary

Every API surface across all nine repositories is catalogued here. Main implements the production routes; this repository defines their reviewed request/response and security contracts. Flutter consumes only contracted Main operations. Federation and CDN remain libraries/compatibility fixtures, not independent API servers. A route marked `registered-only` is intentionally not yet a stable SDK/client operation.

## Production boundaries

- Do not deploy this repository as an API server.
- Do not deploy a general-purpose VPS backend, persistent worker database, public API, media origin or always-on machine. The only permitted VPS role is the optional bounded InstaBox metadata-ingestion worker, with per-job cleanup, hard resource ceilings and Main-side validation.
- Do not change DNS or production origins from this repository.
- Do not publish private internal schemas or service credentials in Flutter builds.
- Production deployment is owned by Main's GitHub Actions workflows and Cloudflare environments.
- A green contract test does not prove live Blogger upload, media playback, OAuth, private-media encryption or production cutover. Those require account-backed acceptance against the real provider and deployed Main Worker.

## Federation event contract

The canonical internal webhook event schema is [federation-webhook-v1.schema.json](contracts/events/federation-webhook-v1.schema.json). It is used only between approved Blueski components. Mastodon and other Fediverse servers continue to receive standard signed ActivityPub activities. See [the federation protocol repository](https://github.com/Trendyzima/federation) for the HMAC verification primitives and operational contract.

Main's Cloudflare Worker and D1 are the production execution and primary durable-state layer for federation routes, actor mappings, remote-object metadata and delivery jobs. D1 remains the durable platform authority; the `federation` package provides portable protocol primitives and `federated-content` provides reference processing/conformance only. No independent federation runtime or second database is required or approved. GitHub Actions is the repository control plane, never the live ActivityPub server.
