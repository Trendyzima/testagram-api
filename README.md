# Testagram Central API

This repository is the **central API contract and integration control plane** for all nine Testagram repositories. It owns the canonical API catalogue, OpenAPI contracts, internal service interfaces, schemas, route maturity, SDKs, versioning and compatibility gates. It is not a product API runtime, gateway, database, general-purpose VPS service, media store or deployment target.

See [Central API Governance](docs/API_CENTRAL_GOVERNANCE.md) and the machine-readable [API governance registry](contracts/registry/api-governance.json). The only production API runtime remains the Main Cloudflare Worker at `https://api.blueski.top`.

## Authoritative nine-repository architecture

The authoritative ownership map is [nine-repository-architecture.json](contracts/registry/eight-repository-architecture.json). The registry is the sole authoritative ownership source; its historical filename is retained for compatibility.

| Repository | Responsibility |
|---|---|
| [Main Testagram](https://github.com/Trendyzima/blogger-and-GitHub-) | Sole product runtime: Cloudflare Worker/Pages, authentication, APIs, publishing, feeds and media orchestration |
| [Flutter Client](https://github.com/Trendyzima/testagram-flutter-client-) | Native UI and native Blogger video player; calls Main |
| [Actions Rank](https://github.com/Trendyzima/actions-rank) | Ranking contracts, evaluation and CI only |
| [Testagram API](https://github.com/Trendyzima/testagram-api) | Central source of truth for all public/internal API contracts, schemas, route inventory, SDKs, versioning and cross-repository compatibility; no runtime |
| [Federation](https://github.com/Trendyzima/federation) | ActivityPub/WebFinger protocol library used through Main |
| [CDN](https://github.com/Trendyzima/cdn-) | Compatibility/delivery tooling only; not a canonical public media store or separate video runtime |
| [The Algorithm](https://github.com/Trendyzima/the-algorithm) | Ranking research and deterministic offline evaluation; no standalone production runtime; AGPL-3.0 review required before source reuse |
| [Community Notes](https://github.com/Trendyzima/communitynotes) | Notes/rating/scoring research and offline evaluation; Main owns product records; Apache-2.0 and third-party artifact notices must be reviewed |
| [Testagram Backend](https://github.com/Trendyzima/Testagram-backend-) | Ninth repository: legacy Go/PostgreSQL source and owner-reported current Instabox VPS workload; migrate required responsibilities before VPS retirement; not a target runtime |

`Trendyzima/Testagram-backend-` is repository nine: the existing Go/PostgreSQL backend source and owner-reported current Instabox VPS workload. Inventory and migrate its required responsibilities into Main/approved managed services; it is not an approved target runtime. `Trendyzima/Testagram-data-centre-` remains supporting/legacy pending reconciliation. There is no general-purpose VPS backend, standalone Go API, Data Centre video service, HLS/DASH runtime or separate production gateway. The only VPS exception is an optional, disabled-by-default video-feed metadata ingestion worker sourced from repository nine; it has a four-hour maximum scratch TTL, hard quotas and no video binaries. Cloudflare Workers/Pages/D1 remain authoritative, and federation never depends on the VPS. GitHub Actions remains the build/deploy control plane.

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
- contracts/registry/eight-repository-architecture.json — authoritative nine-repository ownership and runtime invariants.
- contracts/registry/eight-repository-media-authority.json — media storage authority.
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

The check validates OpenAPI, SDK types, tests, nine-repository ownership, immutable peer source pins and route-contract parity. `verify:main-worker` is the producer-side gate and requires a checkout of the candidate Main Worker source. Dart SDK validation runs in the dedicated CI job.

The source checkout is pinned by immutable commit SHA. Producer CI must check out this repository at that exact revision and run `npm run audit:eight-repository` plus `TESTAGRAM_MAIN_WORKER_SOURCE=../worker/index.ts npm run verify:main-worker`. This validates that the candidate Main Worker implements every contracted route. Never replace immutable pins with a floating branch name.

## API governance boundary

Every API surface across the nine repositories is catalogued here. Main implements the production routes; this repository defines their reviewed request/response and security contracts. Flutter consumes only contracted Main operations. Federation and CDN remain libraries/compatibility fixtures, The Algorithm and Community Notes remain offline research/evaluation sources, not independent API servers. A route marked `registered-only` is intentionally not yet a stable SDK/client operation.

## Production boundaries

- Do not deploy this repository as an API server.
- Do not configure a general-purpose VPS API, Docker-hosted product runtime, container registry deployment, InstaBox full-stack backend or standalone video backend. The narrowly scoped metadata-only video-ingestion worker is governed by the machine-readable architecture registry and Main's VPS ingestion contract.
- Do not change DNS or production origins from this repository.
- Do not publish private internal schemas or service credentials in Flutter builds.
- Production deployment is owned by Main's GitHub Actions workflows and Cloudflare environments.
- A green contract test does not prove live Blogger upload, media playback, OAuth, private-media encryption or production cutover. Those require account-backed acceptance against the real provider and deployed Main Worker.
