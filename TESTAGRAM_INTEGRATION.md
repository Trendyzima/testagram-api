# Blueski new-platform integration contract

This repository owns canonical API contracts and cross-repository compatibility policy. It does not host a gateway, product runtime, database, identity provider or media origin.

The platform is a **greenfield build across exactly ten authoritative integrated repositories**. `Testagram-data-centre-` is auxiliary read-only conformance support outside the ten. The canonical ownership model and runtime connections are defined in [NEW_PLATFORM_ARCHITECTURE.md](docs/NEW_PLATFORM_ARCHITECTURE.md).

## Ten authoritative integrated organs

1. `Trendyzima/blogger-and-GitHub-` — sole production webapp, Worker/API, D1 and product-state authority.
2. `Trendyzima/testagram-flutter-client-` — native Android client consuming reviewed Main APIs.
3. `Trendyzima/testagram-api` — OpenAPI, schemas, SDKs, event envelopes and compatibility contracts.
4. `Trendyzima/actions-rank` — GitHub Actions orchestration, immutable pins and offline evaluation.
5. `Trendyzima/federation` — ActivityPub/WebFinger protocol primitives and conformance.
6. `Trendyzima/cdn-` — Blogger-origin media compatibility and playback/range/cache fixtures.
7. `Trendyzima/the-algorithm` — deterministic ranking research and offline evaluation.
8. `Trendyzima/communitynotes` — contextual-note methodology and scoring evaluation.
9. `Trendyzima/Testagram-backend-` — optional bounded metadata-only video-feed discovery/staging worker.
10. `Trendyzima/federated-content` — Go reference implementation for signed ActivityPub inbox/outbox processing and delivery-state conformance; no independent production runtime or local identity authority.

## Contract rules

- Main is the only production API/runtime, identity, authorization and D1 authority.
- Web and Flutter use the same reviewed Main API origin and typed public contracts.
- Blogger stores each member's own authored public media binaries; Cloudflare D1 stores metadata and verified references only.
- Auxiliary organs do not become independently deployed product services or accept direct client traffic.
- Every public operation must define request/response schemas, authentication, authorization, visibility, ownership, errors and consumer tests.
- Cross-repository pins use immutable full commit SHAs.
- The CI fusion ledger is metadata-only coordination and compatibility evidence, not a production event bus.
- No legacy migration, data import, data transfer, cutover or compatibility migration is part of this new-platform build.

## Blogger publishing and feed invariants

Publishing uses two independently usable routes, with Main as the single canonical identity, ownership, D1 receipt and feed authority.

1. **Route 1 — hybrid:** Web/Flutter submits to Cloudflare Main; Main verifies the member's own writable Blogger blog and sends one bounded, signed operation through the private Instabox VPS relay to that same blog. The relay is only a scoped publisher and metadata worker. Blogger access tokens and post payloads are transient in memory only; the relay does not authenticate members, select blogs, write D1 or become a general backend.
2. **Route 2 — direct:** The web/mobile client uses the member's separately verified Google identity to write directly to that member's Blogger API. The write bypasses the VPS, but Main still performs canonical direct admission, issues the provider-attempt claim and later verifies the exact Blogger post before reconciling it into D1 and feeds.
3. Both routes share one canonical `idempotencyKey`, member/blog ownership, reconciliation identity and Blogger provider quota. The operation key is never replaced by a route-specific key. Distinct operations may use the two routes concurrently; the same operation must never race an ambiguous in-flight provider write. Switching routes cannot bypass Blogger quotas.
4. `providerAttemptId` is a Main-issued, per-provider-attempt fencing token, not a second operation key. A definitive Blogger 4xx rejection (excluding 408) is recorded against that exact attempt. Stale receipts from a prior attempt are rejected. Timeouts, connection loss and other ambiguous outcomes remain unknown and require duplicate discovery/reconciliation, not a blind second insert.
5. A successful reconciliation commits the canonical publication ledger, owner mapping, public feed row and feed-generation revision atomically. The metadata-only `blogger.post.published` service event and consumer delivery are admitted in the same D1 batch only when that reconciliation wins; losing retries create no event.
6. Short-form video posts are interleaved naturally with eligible text/photo posts in feeds while preserving each feed's existing privacy, following, ranking, moderation and creator-ownership rules. The dedicated Shorts surface is an additional view, not the exclusive destination.

## Contract lifecycle

`registered-only` routes are not stable client APIs. Promote an operation only after its Main handler, schema, security semantics, error behavior, tests and web/Flutter consumers agree. See the canonical blueprint for the end-to-end ownership and acceptance model.
