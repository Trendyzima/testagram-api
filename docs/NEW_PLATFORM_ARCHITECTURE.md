# Blueski new-platform architecture — ten integrated organs

**Status:** canonical build blueprint  
**Scope:** greenfield platform construction. This document does not authorize legacy migration, import, data transfer, cutover, or deployment changes.

## Product shape

Blueski is a new social platform built as one coherent product across ten repositories. The repositories are separate engineering organs, not ten competing production services. The platform has one production application/API authority and one shared contract system.

## System authorities

- **Main runtime — `Trendyzima/blogger-and-GitHub-`:** sole web application, production Worker/API, D1 schema and product-state authority. Owns identity, authorization, social graph, feeds, publishing, moderation, notifications, commerce and production orchestration.
- **Blogger — per-member ownership:** each member connects and publishes through their own Blogger blog. Blogger stores the member's authored public media binaries and canonical posts. No central publishing account replaces member ownership.
- **Cloudflare — platform layer:** Workers execute the application/API; D1 stores structured product metadata, relationships, permissions, sync state, indexes and operational records. D1 is not a media-binary store.
- **API contracts — `Trendyzima/testagram-api`:** canonical OpenAPI, schemas, SDKs, event envelopes, route inventory and compatibility rules. It does not host a second API.
- **Flutter — `Trendyzima/testagram-flutter-client-`:** native Android client. It consumes the same reviewed Main API contracts as the web client.
- **Actions Rank — `Trendyzima/actions-rank`:** CI orchestration, immutable dependency pins, compatibility receipts and offline ranking evaluation. It is not a product runtime.
- **Federation — `Trendyzima/federation`:** ActivityPub/WebFinger protocol library and conformance suite. Main owns production routes, identity, consent, storage and delivery state.
- **CDN compatibility — `Trendyzima/cdn-`:** Blogger playback, redirect, range, content-type and cache-isolation compatibility tests. It is not a media origin or byte proxy.
- **Algorithm — `Trendyzima/the-algorithm`:** deterministic ranking components, research and offline evaluation. Main supplies authorized candidate IDs and rechecks visibility after ranking.
- **Community Notes — `Trendyzima/communitynotes`:** note methodology, contribution quality and scoring evaluation. Main owns product records, identity, permissions, moderation and appeals.
- **Video staging and D1 continuity — `Trendyzima/Testagram-backend-`:** the optional metadata-only Blogger video-feed worker keeps a bounded 10 MiB/100-file spool with a four-hour maximum TTL and deletes manifests after Main's durable D1 acknowledgment. A separate source-only journal is restricted to `reaction.set.v1` Like/Unlike desired-state commands, with a 24-hour command TTL, 1 MiB/1,000-record cap, HMAC and Cloudflare Access protection, and no SQL execution. The journal remains disabled until its private ingress, D1 migration, account-specific quota classification and staging replay/idempotency checks are verified. Neither component may store or proxy video bytes, own identity, or become a general backend.
- **Data lifecycle conformance — `Trendyzima/Testagram-data-centre-`:** platform lifecycle, retention, deletion, recovery, privacy and resource-boundary test fixtures. It is not a data centre runtime, independent database or storage origin.

## Runtime connection model

1. Web and Flutter call the same Main API origin and typed public contracts.
2. Main authenticates the caller, applies authorization and visibility rules, then reads or writes Main-owned D1 records.
3. Publishing uses two independently usable routes under one canonical Main publication identity:
   - **Route 1 — hybrid:** Web/Flutter → Cloudflare Main/D1 → signed, narrowly scoped Instabox VPS relay → the member's own Blogger blog. The relay may hold the short-lived Blogger access token and bounded post payload only in memory for that signed request; it does not persist either, authenticate members, decide blog ownership, write D1 or become a general backend.
   - **Route 2 — direct:** Web/Flutter → the member's separately verified Google identity → that member's Blogger API. The write bypasses the VPS; Main still owns direct admission, the one-time provider claim, post verification and canonical D1/feed reconciliation.
   - Both routes share the same canonical `idempotencyKey`, member/blog ownership, reconciliation identity and Blogger provider quota. Distinct operations may use both routes concurrently, but the same operation must not race an ambiguous in-flight provider write. Route switching never bypasses Blogger quotas.
   - Main issues `providerAttemptId` as a per-provider-attempt fencing token, not a second operation key. Only a definitive provider 4xx other than 408 may be recorded against that exact attempt; stale receipts are rejected and timeouts remain unknown.
   - A winning reconciliation atomically commits the publication ledger, owner mapping, public feed row, feed revision and metadata-only service event/delivery. A losing reconciliation creates no canonical rows, revision or event.
4. Public media playback resolves to the verified Blogger origin. Main and D1 hold references and metadata only; clients fetch media bytes directly from Blogger.
5. Ranking receives only Main-authorized candidate identifiers and privacy-minimized signals. Main validates that output is a unique bounded subset and reapplies authorization.
6. Community Notes scoring is advisory. Notes never rewrite source posts; Main owns contribution, rating, status, appeal and audit records.
7. Federation protocol code is called by Main-owned handlers. Only consented, eligible public content is exported.
8. Video discovery is an optional accelerator. Main signs bounded jobs, independently re-fetches and verifies every candidate, and stores accepted metadata in D1. If staging is unavailable, normal Main/Blogger synchronization continues.
9. D1 write continuity uses a separate disabled-by-default bounded journal for `reaction.set.v1` only. Main revalidates authorization, applies commands idempotently in D1 and acknowledges after commit; the journal never executes SQL or becomes a generic mirror.
10. Actions Rank coordinates build-time checks and immutable compatibility evidence. CI ledger events are not a production message bus and cannot mutate production state.
11. Data Centre fixtures test lifecycle and privacy invariants against the new platform contracts without becoming a production data plane.

## Cross-organ integration rules

- Pin every cross-repository dependency to a full immutable commit SHA.
- Keep one canonical owner for each API, schema, identity, data model and runtime capability.
- No client calls auxiliary repositories directly.
- No second identity provider, product database, API gateway, media origin or general-purpose VPS backend. The VPS is limited to bounded video metadata staging and the disabled allowlisted D1 command journal; no outbound ActivityPub relay is approved for activation without explicit user authorization.
- Events are versioned, schema-validated, idempotent and metadata-only. Missing evidence is pending or blocked, never a pass.
- Fail closed on authorization, ownership, privacy, signature or canonical-media verification errors.
- Every client-facing capability must have a typed request/response schema, authentication and authorization rules, ownership semantics, error model, rate/abuse controls, and producer/consumer tests.
- Unsupported capabilities must be explicitly unavailable rather than mocked as successful.

## New-platform acceptance gates

- **Contract:** OpenAPI, route inventory, JSON schemas and generated SDKs agree.
- **Producer:** Main handlers enforce identity, ownership, visibility, idempotency and error semantics.
- **Consumers:** web and Flutter use the same typed operations and handle loading, empty, error, retry, pagination and mutation reconciliation.
- **Organs:** federation, CDN, ranking, notes, video staging and lifecycle fixtures pass their bounded contracts.
- **Security:** no secrets or private member data enter CI events, research fixtures or client bundles.
- **Operations:** bounded retries, backpressure, observability, retention and graceful degradation are tested.
- **Runtime:** staging acceptance proves real authenticated behavior; production acceptance is reported separately and requires live evidence.

## Explicit non-goals

Do not migrate, import, copy, synchronize or cut over legacy platform data or services. Do not recreate a previous backend or preserve old service boundaries merely for compatibility. Build the new product from its approved contracts and ownership model. Historical source may remain archived for reference, but it is not a build dependency.
