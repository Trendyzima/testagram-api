# Testagram API Contracts

This repository is the **contract and CI control plane** for the six-repository Testagram architecture. It is not a product API runtime, gateway, database, VPS service, media store or deployment target.

## Authoritative six-repository architecture

The authoritative ownership map is [six-repository-architecture.json](contracts/registry/six-repository-architecture.json).

| Repository | Responsibility |
|---|---|
| [Main Testagram](https://github.com/Trendyzima/blogger-and-GitHub-) | Sole product runtime: Cloudflare Worker/Pages, authentication, APIs, publishing, feeds and media orchestration |
| [Flutter Client](https://github.com/Trendyzima/testagram-flutter-client-) | Native UI and native Blogger video player; calls Main |
| [Actions Rank](https://github.com/Trendyzima/actions-rank) | Ranking contracts, evaluation and CI only |
| [Testagram API](https://github.com/Trendyzima/testagram-api) | This repository: OpenAPI, route inventory, SDKs and cross-repository contract tests only |
| [Federation](https://github.com/Trendyzima/federation) | ActivityPub/WebFinger protocol library used through Main |
| [CDN](https://github.com/Trendyzima/cdn-) | Compatibility/delivery tooling only; not a canonical public media store or separate video runtime |

There is no VPS, InstaBox machine, standalone Go Backend, Data Centre video service, HLS/DASH video runtime or separate production gateway in the approved architecture. GitHub Actions is the build/deploy control plane; Cloudflare Workers and Pages host Main.

## Native mobile authentication contract

- Google OIDC starts in the system browser through Main's `GET /auth/google/mobile/start` route.
- The app callback is fixed to `testagram://oauth/callback`; state and S256 PKCE bind the transaction.
- Main issues a hashed, single-use authorization code valid for 90 seconds.
- Mobile access tokens are opaque and expire after 15 minutes; refresh tokens are opaque, hashed at rest, rotated on use and valid for 30 days.
- Reuse of a consumed refresh token revokes the entire mobile session. Logout revokes the session and all its refresh tokens.
- Flutter stores only the refresh token in OS secure storage; access tokens remain in memory. Google provider tokens never enter the app.
- Main owns all identity, OAuth, session and revocation decisions; this repository documents the contract and generates client types only.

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
- contracts/internal/openapi/ — internal protocol contracts; never ship these to Flutter.
- contracts/route-inventory/ — source-audited route inventory for Main.
- contracts/registry/six-repository-architecture.json — authoritative six-repository ownership and media invariants.
- contracts/registry/six-repository-media-authority.json — media storage authority.
- contracts/sources.lock.json — immutable source pins for cross-repository validation.
- packages/typescript/ and packages/dart/ — generated/typed client foundations.
- scripts/ — contract source checkout, schema and route validation.
- .github/workflows/ — GitHub Actions CI only.

## Development and validation

Install Node.js and run:

```sh
npm ci
npm test
npm run lint:openapi
npm run audit:flutter-backend
```

The source checkout is pinned by immutable commit SHA. It must validate the candidate Flutter client and Main Worker contracts without adding a runtime dependency. Never replace immutable pins with a floating branch name.

## Production boundaries

- Do not deploy this repository as an API server.
- Do not configure a VPS, Docker service, container registry, InstaBox machine or standalone video backend.
- Do not change DNS or production origins from this repository.
- Do not publish private internal schemas or service credentials in Flutter builds.
- Production deployment is owned by Main's GitHub Actions workflows and Cloudflare environments.
- A green contract test does not prove live Blogger upload, media playback, OAuth, private-media encryption or production cutover. Those require account-backed acceptance against the real provider and deployed Main Worker.
