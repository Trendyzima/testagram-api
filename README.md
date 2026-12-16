# Testagram API Contract Governance

> **Repository tag: `TESTAGRAM-API-CONTRACTS`** — versioned OpenAPI, schemas, SDKs, source pins and compatibility governance only. This repository is not a runtime gateway, product API, identity service or media store.

## Six-repository ownership

| Repository | Authority |
|---|---|
| [`blogger-and-GitHub-`](https://github.com/Trendyzima/blogger-and-GitHub-) | Sole production application, Cloudflare Worker/D1, identity, authorization, Blogger publishing, media lifecycle, feeds and deployment |
| [`testagram-flutter-client-`](https://github.com/Trendyzima/testagram-flutter-client-) | Native client, local file selection and playback; consumes Main's public API |
| [`testagram-api`](https://github.com/Trendyzima/testagram-api) | This repository: schemas, OpenAPI, SDKs and compatibility contracts only |
| [`actions-rank`](https://github.com/Trendyzima/actions-rank) | Immutable source pins and cross-repository CI only |
| [`federation`](https://github.com/Trendyzima/federation) | ActivityPub protocol primitives and conformance tests only |
| [`cdn-`](https://github.com/Trendyzima/cdn-) | Blogger-origin compatibility fixtures only; no deployed media service |

Main is the sole public product API runtime. Do not configure Flutter against a separate Backend, Data Centre, Algorithm, CDN or Federation runtime. This repository's SDKs and schemas never authorize a request; Main validates identity, ownership, visibility and permissions.

## Canonical Blogger media contract

Blogger is the canonical binary host for Testagram-authored public images and videos. Each member uses their own connected, writable Blogger blog. Main owns the only upload coordinator and verified media lifecycle.

- Images use member-authorized Gmail API Mail2Blogger ingestion, exact Blogger draft reconciliation and hosted-image verification.
- Videos use a metadata-only Blogger draft, native Blogger editor upload, exact post synchronization and provider verification.
- D1 stores ownership, lifecycle and verified-reference metadata only; no media bytes.
- Direct Blogger CDN URLs are native-playable only after byte-range verification. Tokenized `video.g?token=...` URLs remain exact Blogger-owned native-player references.
- Testagram-authored YouTube upload sessions are retired (HTTP 410). Optional read-only external references are not storage or playback fallbacks.
- Blogger media is public-origin; private messages, encrypted conversations, private communities and followers-only attachments fail closed.
- Federation shares only eligible public verified references. CDN compatibility tests never proxy or cache media bytes.

The versioned schemas in `contracts/schemas/` describe the same Main-owned lifecycle for web and Flutter. In particular, `blogger-video-playback-v1.schema.json` distinguishes range-verified direct Blogger media from the opaque Blogger native player.

## Contract contribution rules

1. Audit the exact Main Worker route and tests before documenting a route.
2. Keep OpenAPI aligned to the deployed Main contract; a schema or registry entry is not proof of runtime availability.
3. Never publish private Worker bindings, D1 details, OAuth tokens, Gmail/Blogger secrets or internal service credentials in public OpenAPI or generated SDKs.
4. Keep upload idempotency, owner/blog checks, media visibility and provider verification server-side.
5. Do not invent success responses or silently fall back to another provider.
6. Validate source pins across all six repositories; update pins only after reviewed commits are available.
7. Separate CI evidence from real Blogger account, Android device and production deployment acceptance.

## Quick start

Requirements: Node.js 22+, npm 10+.

```sh
npm install
npm run sources:checkout
npm run check
```

Validate the public spec:

```sh
npx --yes @redocly/cli lint contracts/openapi/testagram-v1.yaml
```

## Layout

- `contracts/openapi/` — public Main Worker OpenAPI contract.
- `contracts/internal/openapi/` — private build-time integration contracts; never export to Flutter.
- `contracts/schemas/` — versioned media, upload and playback DTO schemas.
- `contracts/registry/` — six-repository authority and immutable source registry.
- `contracts/sources.lock.json` — immutable upstream source snapshots.
- `docs/SIX_REPOSITORY_INTEGRATION.md` — complete six-repository ownership and media boundary.
