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

## Payload privacy and media boundaries

Allowed payloads contain only opaque references, status values, bounded counters, timestamps, trace identifiers, source revisions and hashes. Never include post bodies, captions, email addresses, phone numbers, OAuth tokens, cookies, session IDs, payment credentials, private keys, raw webhook bodies, private feed history, precise location, or media bytes. Private-resource events may carry an opaque reference only when the consumer is authorized for that resource; do not use this schema to broadcast private content.

Blogger remains the canonical binary origin for member-authored video. Federated media remains at the remote origin. CDN events describe compatibility and cache decisions only; they never instruct a service to mirror or proxy media bytes.

## Activation gates

- Implement producer-side durable outbox writes and consumer-side authenticated acknowledgements.
- Verify event signatures against exact raw bytes and test replay, tampering, duplicate delivery, digest conflict and retry exhaustion.
- Confirm consumer identity and per-consumer key separation.
- Do not create, duplicate or overwrite production webhook endpoints or secrets without explicit authorization.
- Keep event delivery disabled until each consumer endpoint and credential has been provisioned and verified.
