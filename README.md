# TESTAGRAM-API — canonical contracts and compatibility authority

## Purpose in the Testagram ecosystem

The canonical contract authority: versioned OpenAPI, JSON Schemas, event and route contracts, generated SDKs, compatibility policy, source pins and cross-repository integration checks. It defines the reviewed API boundary shared by all nine integrated repositories, with Main as the sole runtime.

**Boundary:** It hosts no product runtime and cannot independently change production behavior. Main implements the contracts; clients and workers consume them.


## Testagram's current nine-repository architecture (owner-approved)

Canonical machine-readable ownership: [nine-repository-architecture.json](contracts/registry/nine-repository-architecture.json). Video candidate contract: [VIDEO_DISCOVERY_CONTRACT_V1.md](docs/VIDEO_DISCOVERY_CONTRACT_V1.md).

This current contract supersedes older README references to six, seven or eight repositories and any conflicting historical deployment topology.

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
| Testagram-backend- | Isolated temporary InstaBox video-discovery/validation worker and reusable ingestion logic | Optional bounded worker; not a second product backend |

### Unified video ingestion and delivery

The temporary InstaBox worker scans only public `blogspot.com` Atom feeds; custom-domain Blogger blogs remain supported through Main's normal synchronization path.

1. Main is authoritative for member identity, Google/Blogger grants, connected blog IDs, ownership, public visibility, the durable D1 video catalogue, feed APIs and deployment.
2. Main owns bounded job admission and schedules the optional worker for an explicitly connected member-owned blog. The worker in Testagram-backend- fetches only permitted Blogger feed metadata and returns untrusted candidates; Main independently revalidates ownership, visibility and canonical post state before promotion. Actions Rank performs cross-repository CI and offline ranking evaluation only; it does not schedule production ingestion or own user, session, social or catalogue state.
3. Worker results use a versioned Testagram API contract. Main independently revalidates the member/blog/post relationship, visibility, canonical source and idempotency before upserting metadata.
4. Blogger remains the canonical binary host for public Blogger videos. D1 stores durable metadata and stable pagination keys, not video bytes. No temporary worker URL may enter a public feed.
5. The webapp and Flutter consume Main's public video/feed APIs. CDN and Flutter tests verify byte-range playback, seeking, buffering and Blogger's native video.g player.
6. Federation carries eligible public activity references without copying media. Ranking can reorder only Main-authorized candidate IDs. Community Notes adds separately attributed context and never silently edits source posts.
7. When InstaBox is idle or unavailable, previously indexed feed entries remain available. New discovery waits for the next successful run. Playback still depends on the canonical Blogger source being reachable.

### InstaBox resource and lifecycle policy

- Run only a dedicated video-ingestion workload, not the retired general-purpose Go API/PostgreSQL/MinIO stack.
- Wake only for real bounded jobs; no artificial keepalive probes or endless resume loops.
- Enforce job deadlines, concurrency limits, download byte caps, CPU/memory limits, disk watermarks, per-job scratch directories, log rotation and cleanup on success, failure, timeout and restart.
- Persist checkpoints and accepted metadata outside the worker before deleting scratch data. Never delete persistent databases, volumes or user media during cleanup.
- Allow provider auto-pause after each bounded batch. The orchestration runs hourly so even the default 30-minute idle policy can suspend the machine between jobs; it never wakes an operator-stopped machine. Disposable-machine deletion is allowed only after proving no durable state is stored on that machine.
- Keep secrets in approved GitHub Actions/Worker secret stores. Never put InstaBox credentials, Google grants or service tokens in client code, logs or committed files.
- Existing authentication, member-owned Blogger ownership and canonical production domains remain unchanged.

### Integration acceptance

Prove duplicate-safe discovery; Main-side ownership and visibility enforcement; durable feed availability while InstaBox is stopped; stable pagination; transient-fetch recovery; cleanup after success and crash; resource-limit enforcement; Blogger-native playback and HTTP range behavior; and no authentication regression. A green repository build alone is not system acceptance.

**This repository owns:** versioned public/internal API schemas, OpenAPI documents, ingestion job/result envelopes, event definitions, error semantics, cursor contracts, compatibility tests and SDK generation. It does not host an API gateway, database or worker runtime.

**Video integration:** define worker-to-Main ingestion request/response, stable job/run identifiers, idempotency key, blog/post identity tuple, source and visibility evidence, metadata fields, bounded result sizes, retryable/permanent error classes and pagination contract. Never expose Google tokens, InstaBox secrets or private member data to public clients. Main remains the only production API implementation.

---

# Testagram Central API

This repository is the **central API contract and integration control plane** for all nine Testagram repositories. It owns the canonical API catalogue, OpenAPI contracts, internal service interfaces, schemas, route maturity, SDKs, versioning and compatibility gates. It is not a product API runtime, gateway, database, VPS service, media store or deployment target.

See [Central API Governance](docs/API_CENTRAL_GOVERNANCE.md) and the machine-readable [API governance registry](contracts/registry/api-governance.json). The only production API runtime remains the Main Cloudflare Worker at `https://api.blueski.top`.

## Historical six-repository baseline (superseded by the nine-repository architecture)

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

The active OpenAPI and route inventory intentionally omit the retired /api/video/* creator/HLS service routes. Historical upstream schemas and the old services registry are retained only for migration audit; they are not deployment instructions or production service discovery.

## Repository layout

- contracts/openapi/ — public Main API OpenAPI specification.
- contracts/internal/openapi/ — private contract snapshots; historical Federation service snapshots are not active runtime APIs.
- contracts/protocols/ — active protocol APIs served by Main, including ActivityPub/WebFinger.
- contracts/route-inventory/ — source-audited route inventory for Main.
- contracts/registry/nine-repository-architecture.json — authoritative nine-repository ownership and runtime invariants.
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

The check validates OpenAPI, SDK types, tests, nine-repository ownership, source pins and route-contract parity. `verify:main-worker` is the producer-side gate and requires a checkout of the candidate Main Worker source. Dart SDK validation runs in the dedicated CI job.

The source checkout is pinned by immutable commit SHA. Producer CI must check out this repository at that exact revision and run `npm run audit:nine-repository` plus `TESTAGRAM_MAIN_WORKER_SOURCE=../worker/index.ts npm run verify:main-worker`. This validates that the candidate Main Worker implements every contracted route. Never replace immutable pins with a floating branch name.

## API governance boundary

Every API surface across all nine repositories is catalogued here. Main implements the production routes; this repository defines their reviewed request/response and security contracts. Flutter consumes only contracted Main operations. Federation and CDN remain libraries/compatibility fixtures, not independent API servers. A route marked `registered-only` is intentionally not yet a stable SDK/client operation.

## Production boundaries

- Do not deploy this repository as an API server.
- Do not deploy a general-purpose VPS backend, persistent worker database, public API, media origin or always-on machine. The only permitted VPS role is the optional bounded InstaBox metadata-ingestion worker, with per-job cleanup, hard resource ceilings and Main-side validation.
- Do not change DNS or production origins from this repository.
- Do not publish private internal schemas or service credentials in Flutter builds.
- Production deployment is owned by Main's GitHub Actions workflows and Cloudflare environments.
- A green contract test does not prove live Blogger upload, media playback, OAuth, private-media encryption or production cutover. Those require account-backed acceptance against the real provider and deployed Main Worker.
