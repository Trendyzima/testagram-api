# Platform service webhook contract v1

Status: shared API contract. This document defines the event boundary; it does not claim that every producer or consumer has been activated in production.

## Purpose

Every integrated organ can publish or consume the same versioned, signed, metadata-only event format. This complements the GitHub repository webhook gateway (repository automation) and the Federation webhook contract (ActivityPub-specific lifecycle events). It does not replace ActivityPub HTTP Signatures or remote inbox/outbox delivery.

Schema: `contracts/events/platform-service-webhook-v1.schema.json`.

## Service coverage

- Main: identity/profile and Blogger publication lifecycle.
- Flutter: client sync completion and device-side delivery state (never credentials).
- API contracts: compatibility and contract revision notifications.
- Actions Rank: asynchronous ranking evaluation and contract verification.
- Federation: accepted activities and delivery-state notifications.
- CDN compatibility: origin/range/cache compatibility verification; never media bytes.
- Algorithm: ranking evaluation completion; never live ranking authority.
- Community Notes: note publication/moderation-state metadata.
- Notifications: delivery-state metadata.
- Commerce: order/payment lifecycle state references only; never payment credentials or raw callback secrets.
- Video ingestion and Data Centre: bounded ingestion, retention and conformance lifecycle metadata.

The producer field uses the exact stable node IDs in the ten-repository registry: `main`, `flutter`, `api-contracts`, `actions-rank`, `federation`, `cdn-compat`, `algorithm`, `community-notes`, `video-worker` and `data-centre`. The event type is domain-owned and must be added to this schema before any producer emits it.

## Signing and delivery

Use the shared Blueski webhook signing profile:
- `X-Blueski-Event-Id`: exact envelope event ID.
- `X-Blueski-Webhook-Timestamp`: Unix seconds.
- `X-Blueski-Webhook-Signature`: `v1=<lowercase-hex-HMAC-SHA256>`.
- MAC input: `<timestamp>.<event-id>.<exact-raw-body>`.
- Derive a distinct HMAC key for each consumer using HKDF-SHA-256 and a fixed, versioned context. Never share one consumer's derived key with another.
- Reject timestamps outside five minutes, mismatched event IDs, malformed signatures, unknown event types, unknown fields and bodies larger than 16 KiB.
- Persist a durable outbox row before acknowledging a producer action. Consumers durably deduplicate the event ID before returning an acknowledgement.
- Retry transient failures with bounded exponential backoff and jitter; move exhausted or conflicting deliveries to a dead-letter state. Preserve event identity across retries.
- A successful HTTP response is not sufficient evidence of delivery unless the consumer acknowledgement references the exact event ID and canonical event digest.

Cloudflare Queues may wake a consumer but are not the sole durable event store. GitHub Actions and repository_dispatch remain a low-volume repository control plane, not the per-action product runtime. Main owns authorization and durable product event admission; service adapters remain independently deployable and must degrade safely when a consumer is unavailable.

**Legacy control-plane distinction:** Main's existing `GET /api/webhooks/github/outbox/pending` route is a rate-limited, metadata-only pull surface used by the Actions Rank publisher. It is not the signed per-consumer platform webhook transport defined here and must not carry private or member-level events. Keep it restricted to opaque repository-control metadata. Before using it for any broader consumer or sensitive event class, replace/augment it with per-consumer authentication, bounded leases, and an acknowledgment bound to the exact event ID and digest. Do not silently reuse its current unauthenticated polling behavior as the platform delivery implementation.

## Blogger and D1/VPS continuity event catalogue

The following additional event types are part of the v1 metadata envelope. They describe state transitions only; they do not grant receivers authority to perform the underlying operation.

| Event type | Producer | Meaning and emission point |
|---|---|---|
| `blogger.blogs.reconcile.queued` | Main | Main durably records a reconciliation request after verified Blogger discovery and a classified D1 write-capacity failure. |
| `blogger.blogs.reconcile.applied` | Main | D1 replay completes the member-owned blog upsert and ownership readback. |
| `blogger.blogs.reconcile.rejected` | Main | Replay rejects a stale, conflicting, or no-longer-authorized candidate; no ownership is inferred from the event. |
| `continuity.d1.quota.observed` | Main | A supported D1 capacity/quota condition is classified. Include only a bounded reason code and opaque resource reference. |
| `continuity.vps.job.accepted` | video-worker | The bounded metadata worker durably accepts a Main-authorized job. This is not proof that Main accepted its result. |
| `continuity.vps.job.acknowledged` | Main | Main durably accepts and independently verifies a returned metadata manifest; the exact temporary worker item may now be reclaimed. |
| `continuity.vps.job.expired` | video-worker | A temporary manifest expires without a verified Main acknowledgment. |
| `continuity.replay.completed` | Main | A bounded journal replay batch completes and its D1 results are read back. |
| `continuity.failback.verified` | Main | Main verifies D1 recovery and idempotent reconciliation before ending temporary continuity handling. |

### Event ordering and idempotency

- Event `id` is immutable across retries. Persist the outbox row and canonical payload digest before acknowledging the originating action.
- Receivers persist a unique receipt keyed by `(consumer_id, event_id)`. Repeated delivery with the same digest returns the original acknowledgment; the same ID with a different digest is a hard conflict and must be quarantined.
- A receiver acknowledges only after its durable state transition commits. An HTTP 2xx without the matching event ID and digest is not a durable acknowledgment.
- Consumers may observe events out of order. Compare referenced resource state/version against the authorized read model and ignore stale transitions; event order never overrides Main/D1 authority.
- Transient network, 429, 5xx and timeout outcomes remain retryable with bounded exponential backoff plus jitter and a `Retry-After` floor. Permanent schema/signature/authorization/digest conflicts go to dead letter with a sanitized reason code.
- Leases require a fencing token or generation. Expired workers cannot acknowledge or overwrite a newer lease. A retry reuses the event ID and idempotency key.
- Backpressure is explicit: pause admission before capacity is exhausted, preserve all unexpired accepted work, and expose queue age/depth and oldest pending age. Never evict an unacknowledged event to make room.

### Blogger, D1 and Instabox separation

- Blogger does not become a generic webhook producer. Main emits Blogger lifecycle events only after a confirmed Blogger operation or verified reconciliation, and includes only opaque resource references and safe status metadata.
- D1 is the durable product-state and outbox authority. A VPS journal command is a separately authenticated, bounded command/lease protocol; event notifications do not replace its command digest, lease, acknowledgment or replay contract.
- Instabox may emit only bounded worker lifecycle metadata. It cannot assert blog ownership, authorize a member, promote a candidate into a feed, or declare a D1 write successful.
- Main independently re-fetches the exact Blogger blog/post with the member's own grant, validates ownership/public visibility and persists verified metadata before emitting `blogger.blogs.reconcile.applied` or `continuity.vps.job.acknowledged`.
- D1 quota exhaustion does not turn the VPS into the source of truth. Main records the classified condition, queues only approved operations, and reconciles them idempotently into D1 before failback.
- These event types are contract additions, not production endpoint activation. Each producer/consumer pair still requires an explicit endpoint, per-consumer key, migrations, tests, and controlled activation approval.

### Operational signals

Use `status`, `reason_code`, `attempt`, `expires_at`, `duration_ms`, `count`, and `trace_id` only where applicable. Do not include raw Blogger URLs, blog IDs, member IDs, OAuth grants, content, media URLs, private payloads, or VPS hostnames in broadly distributed events. Dashboards aggregate counts and age buckets, not member-level records.

## Payload privacy and media boundaries

Allowed payloads contain only opaque references, status values, bounded counters, timestamps, trace identifiers, source revisions and hashes. Never include post bodies, captions, email addresses, phone numbers, OAuth tokens, cookies, session IDs, payment credentials, private keys, raw webhook bodies, private feed history, precise location, or media bytes. Private-resource events may carry an opaque reference only when the consumer is authorized for that resource; do not use this schema to broadcast private content.

Blogger remains the canonical binary origin for member-authored video. Federated media remains at the remote origin. CDN events describe compatibility and cache decisions only; they never instruct a service to mirror or proxy media bytes.

## Activation gates

- Implement producer-side durable outbox writes and consumer-side authenticated acknowledgements.
- Verify event signatures against exact raw bytes and test replay, tampering, duplicate delivery, digest conflict and retry exhaustion.
- Confirm consumer identity and per-consumer key separation.
- Do not create, duplicate or overwrite production webhook endpoints or secrets without explicit authorization.
- Keep event delivery disabled until each consumer endpoint and credential has been provisioned and verified.
