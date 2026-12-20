# Million-member API contract

This repository defines contracts only; Main remains the sole production API runtime.

## API requirements
- Every collection route declares maximum page size, opaque cursor semantics, stable ordering and cursor-expiry behavior.
- Cursor contents are integrity-protected and bind to the authenticated member, query/filter, visibility scope and sort version. Clients must treat cursors as opaque.
- Mutating routes document idempotency behavior, replay window, conflict response and retryability.
- Authentication errors distinguish unauthenticated, expired session, revoked session, provider cancellation and authorization denial without leaking account existence.
- Rate-limit responses use a stable error schema and `Retry-After`.
- Async operations return a durable operation/job identifier and status contract; HTTP acceptance is not proof that an external provider completed the work.
- Public cache semantics are explicit. Private/member-specific data is never publicly cacheable.
- API versions are additive where possible; breaking changes require versioned schema, generated SDK update and Flutter compatibility coverage.

## Required route contract metadata
For each high-volume route record: owner, auth scope, visibility rule, page cap, ordering, cursor version, idempotency, rate-limit class, cache policy, retry policy, error envelope, D1 index/query owner and observability fields.

## Capacity validation
Synthetic load tests must cover auth refresh, home feeds, profiles, search, notifications, comments/reactions, community discovery and federated inbox/outbox. Report p50/p95/p99, error rates, rate-limit behavior, cursor stability under concurrent writes, database read/write amplification and cache hit ratio. No measured capacity is implied by this specification.

## Social capability boundaries
- X-style threads, quotes, reposts, polls and bookmarks are Testagram-native features.
- Quora-style question/answer/topic features are Testagram-native.
- Mastodon/Elk interoperability uses the ActivityPub protocol contract.
- Bluesky AT Protocol is a separate, not-yet-contracted adapter; ActivityPub compatibility must never be represented as ATProto compatibility.
- Facebook-inspired groups, pages, events and marketplace discovery are Testagram-native features, not Facebook API integrations.
- All APIs remain in Main's route inventory and OpenAPI. Do not invent parallel runtimes or duplicate route ownership.
