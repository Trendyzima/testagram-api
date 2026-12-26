# Blueski new-platform integration contract

This repository owns canonical API contracts and cross-repository compatibility policy. It does not host a gateway, product runtime, database, identity provider or media origin.

The platform is a **greenfield build across ten integrated repositories**. The canonical ownership model and runtime connections are defined in [NEW_PLATFORM_ARCHITECTURE.md](docs/NEW_PLATFORM_ARCHITECTURE.md).

## Ten integrated organs

1. `Trendyzima/blogger-and-GitHub-` — sole production webapp, Worker/API, D1 and product-state authority.
2. `Trendyzima/testagram-flutter-client-` — native Android client consuming reviewed Main APIs.
3. `Trendyzima/testagram-api` — OpenAPI, schemas, SDKs, event envelopes and compatibility contracts.
4. `Trendyzima/actions-rank` — GitHub Actions orchestration, immutable pins and offline evaluation.
5. `Trendyzima/federation` — ActivityPub/WebFinger protocol primitives and conformance.
6. `Trendyzima/cdn-` — Blogger-origin media compatibility and playback/range/cache fixtures.
7. `Trendyzima/the-algorithm` — deterministic ranking research and offline evaluation.
8. `Trendyzima/communitynotes` — contextual-note methodology and scoring evaluation.
9. `Trendyzima/Testagram-backend-` — optional bounded metadata-only video-feed discovery/staging worker.
10. `Trendyzima/Testagram-data-centre-` — new-platform lifecycle, retention, deletion, recovery, privacy and resource-boundary conformance fixtures.

## Contract rules

- Main is the only production API/runtime, identity, authorization and D1 authority.
- Web and Flutter use the same reviewed Main API origin and typed public contracts.
- Blogger stores each member's own authored public media binaries; Cloudflare D1 stores metadata and verified references only.
- Auxiliary organs do not become independently deployed product services or accept direct client traffic.
- Every public operation must define request/response schemas, authentication, authorization, visibility, ownership, errors and consumer tests.
- Cross-repository pins use immutable full commit SHAs.
- The CI fusion ledger is metadata-only coordination and compatibility evidence, not a production event bus.
- No legacy migration, data import, data transfer, cutover or compatibility migration is part of this new-platform build.

## Contract lifecycle

`registered-only` routes are not stable client APIs. Promote an operation only after its Main handler, schema, security semantics, error behavior, tests and web/Flutter consumers agree. See the canonical blueprint for the end-to-end ownership and acceptance model.
