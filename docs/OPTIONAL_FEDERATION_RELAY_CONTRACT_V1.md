# Optional ActivityPub relay contract v1

Main Worker and D1 remain authoritative for every actor, key, inbox/outbox, activity body, recipient URL, and delivery state. Instabox is only an optional outbound executor. It is not a Mastodon instance and is never required for Mastodon federation.

The relay job schema is metadata-only. It contains opaque job and delivery identifiers, canonical activity ID, idempotency key, the 256-bit Main D1 fencing token, timestamps and bounded attempt number. The same fencing token must be returned in the execution envelope and acknowledgment; Main rejects stale tokens. It must not contain the remote inbox URL, ActivityPub body, private key, actor/member data, credentials, Blogger data or media.

## Limits
- TTL is at most **15 minutes**.
- Spool limit is **256 records / 64 MiB**. Delete expired records first, then evict oldest-first FIFO.
- Five attempts maximum including the first; retry only timeout, 408, 425, 429 and 5xx. Backoff starts at 5 seconds and is capped at 5 minutes.
- A delivered acknowledgment must include the remote inbox's 2xx status.
- Main persists and verifies the acknowledgment before the VPS deletes the spool entry.

## Fail-open and lease fencing
Main uses a distinct relay-pending state with an explicit lease and fencing token. The ordinary direct dispatcher must not reclaim a relay-pending delivery using its ordinary stale-sending timeout. Direct delivery runs immediately when the relay is known unavailable or definitively rejects the offer. An ambiguous offer timeout must not cause a second POST; Main reconciles the same idempotency key and lease. A late acknowledgment with an expired fencing token is rejected.

## Temporary data
Instabox may retain only opaque job/delivery identifiers, idempotency key, attempt, timestamps, lease fingerprint and minimal result/ack metadata. Request body, inbox URL, actor registry, follower graph, keys, credentials, user data and media are never persisted there. Delete the temporary ledger after durable Main acknowledgment; TTL and FIFO cleanup are crash/quota safeguards. If cleanup cannot establish limits, reject relay work and allow Main to deliver directly.

The transient execution envelope carries Main-generated legacy HTTP Signature headers and an RFC9421 fallback header set. The VPS tries the legacy signature first and retries once with RFC9421 only after a 400/401 response; the body and inbox remain memory-only and the delivery-start marker prevents a restart from repeating an ambiguous POST.
