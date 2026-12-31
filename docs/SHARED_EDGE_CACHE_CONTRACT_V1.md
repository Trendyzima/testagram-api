# Shared edge-cache contract v1

Status: canonical API policy for the Blueski Fusion architecture. This contract defines cache safety and interoperability; it does not authorize a new CDN runtime, cache purge credential, production route, or DNS change.

## 1. Purpose

Repeated requests for the same public representation should reuse a shared Cloudflare edge representation. The API must not execute Main, D1, Blogger or VPS work for every viewer of the same warm public object when the deployed edge cache can serve it safely.

"100% cache use" is defined as 100% of eligible public, non-personalized GET/HEAD routes having an explicit shared-cache policy. It does not mean every API call is cacheable or that a 100% hit ratio is possible.

## 2. Cache classes

| Class | Examples | Required response policy |
|---|---|---|
| Immutable public | Fingerprinted static build assets | Long-lived immutable; exact content-addressed URL |
| Public aggregate | Public topics, public feed revision | Explicit short shared TTL, bounded stale-while-revalidate, validator |
| Public feed | Public Blogger feed pages | Explicit CDN TTL and stale policy; normalized pagination; no private data |
| Mutable public social feed | Unified public posts, public videos | No shared caching until durable generation/invalidation and privacy gates pass |
| Personalized | Home/Following feeds, per-user ranking, liked/reposted/voted state | private, no-store |
| Sensitive | Authentication, OAuth, inbox, messages, notifications, private groups, payment, moderation | private, no-store |
| Media | Public immutable static files only | Cache only when canonical URL is immutable and non-token-bearing; Blogger media stays at its owner-controlled canonical origin |

## 3. Required response headers

For an eligible public representation, Main must explicitly set:
- `Cache-Control` for browser behavior;
- `Cloudflare-CDN-Cache-Control` for Cloudflare shared-edge behavior;
- `ETag` or `Last-Modified` when a stable validator is available;
- `Vary: Accept-Encoding` where required by the runtime, and `Vary: Origin` when CORS representation differs by origin.

Do not use `Vary: Cookie` or `Vary: Authorization` to make personalized responses shareable. Such responses are private/no-store.

Do not rely on Worker Cache API hits as shared-edge hits: Cache API is local to a Cloudflare data center and the Worker still runs.

## 4. Canonical cache key

The key includes canonical hostname, route, schema version, normalized pagination and every public representation-shaping flag. The key must not depend on cookies, Authorization, session IDs, account IDs, follower graph, private group membership, or per-user ranking.

Never drop a query parameter from the key until a contract test proves it cannot change the response.

## 5. Invalidation and privacy

For mutable public content, shared caching is blocked until:
1. publish, edit, delete, unpublish, privacy, moderation, disconnect and ownership changes all advance a durable generation;
2. the generation update is atomic with the authoritative write or guaranteed by a durable outbox;
3. every representation key contains the generation;
4. a client that observes a new generation cannot receive an older generation;
5. empty results cannot mask newly indexed posts;
6. tests prove private/deleted content cannot be served after the documented revocation boundary.

A local Worker Cache API deletion is not proof that every Cloudflare location has evicted an object. Do not claim global purge based on local deletion.

## 6. Security and continuity

- Private and personalized API responses must be private/no-store.
- No cache may contain OAuth grants, session credentials, signed player URLs, private media or payment data.
- Instabox VPS is not a general-purpose cache or D1 mirror. It remains limited to bounded operation-specific continuity and temporary video metadata staging.
- Blogger remains the canonical store for each member's own Blogger content and media.
- Cache outage, eviction or miss must fall back to the authorized origin path; it must not bypass Main's ownership/privacy checks.

## 7. Measurement

Report separately:
- shared Cloudflare edge HIT/MISS/STALE/BYPASS;
- Worker Cache API HIT/MISS;
- browser/service-worker local HIT/MISS;
- Worker invocations and CPU;
- D1 reads/writes;
- Blogger upstream requests;
- origin and edge bytes;
- p50/p95/p99 latency and error rates.

For a warm public representation:
`origin_requests = edge_requests × (1 - edge_hit_ratio) + revalidations + cold_misses`

Only a verified shared-edge HIT may be counted as a Worker bypass. A Worker Cache API HIT still counts as a Worker invocation.

Initial acceptance target: at least 95% shared-edge HIT on warm eligible public traffic, progressing toward 99% after invalidation and privacy tests pass. Keep at least 30% resource headroom. These are measured targets, not guarantees.

## 8. Release gates

- Every GET/HEAD route has a declared cache class.
- All eligible public routes have tested shared-cache headers and canonical keys.
- All private/personalized routes are private/no-store.
- Cache hits bypass Worker and D1 execution where the deployed route supports edge caching.
- Cold misses are bounded and coalesced; no origin stampede.
- Publish/edit/delete/privacy/moderation/disconnect/ownership invalidation passes across regions.
- 24-hour 100K-DAU workload and peak concurrency tests remain within Worker, D1, Blogger and bandwidth budgets.
- No production capacity claim until live response headers and metrics prove the result.

## Main runtime generation contract

Main's durable generation is the singleton `blogger_public_feed_revision`, advanced by D1 triggers in migration `20261231_public_feed_generation.sql`. Source-row mutation and generation advancement are transactionally coupled. Consumers must treat this revision as a monotonic content/eligibility generation, not as proof that a CDN cache has been purged. Unified mutable post bodies remain `no-store` until a global invalidation or revocation-safe strategy is proven. Local Worker Cache API deletion is not a global purge.

