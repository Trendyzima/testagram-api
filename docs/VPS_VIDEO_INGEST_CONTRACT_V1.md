# VPS Blogger video-feed ingestion contract v1

## Purpose and ownership

Repository nine, `Trendyzima/Testagram-backend-`, contains one isolated Go worker for optional public Blogger Atom-feed metadata discovery. This is not the legacy Go API or PostgreSQL backend.

- Main Worker/D1 is the only product runtime and authority for identity, authorization, member-owned Blogger connections, blog/post ownership, visibility, candidate admission, the durable public video catalogue, feeds and production releases.
- Each member continues to publish through their own connected Blogger blog. Blogger remains the durable binary media origin.
- Main is the only caller of the private worker API. Main creates bounded jobs, receives manifests, independently verifies candidates and acknowledges the worker manifest only after D1 has durably accepted the candidate metadata.
- Actions Rank remains GitHub Actions control-plane validation and offline evaluation. It does not dispatch production ingestion jobs or host a runtime API.
- The worker has no identity, OAuth, product database, public API, playback, federation, media-origin or durable-state authority.

OpenAPI: [vps-video-ingest-v1.yaml](../contracts/internal/openapi/vps-video-ingest-v1.yaml)\n\nProvider machine API: [InstaBox Machine API Integration Contract](INSTABOX_MACHINE_API_CONTRACT.md). The provider API is used only for narrowly scoped machine inspection/operations; it is distinct from the Main-to-worker HTTP API below.

Schemas:
- [Job request](../contracts/schemas/vps-video-ingest-job-v1.schema.json)
- [Temporary manifest](../contracts/schemas/vps-video-ingest-manifest-v1.schema.json)

## Private API

Origin: `https://ingest.blueski.top`, restricted by Cloudflare Access. It is not a public product API.

| Method and path | Caller | Purpose |
|---|---|---|
| `GET /healthz` | Protected operations/health check | Liveness: `{\"ok\":true,\"role\":\"metadata-ingest\"}` |
| `GET /readyz` | Main before job dispatch | Readiness and bounded spool capacity; a readable full spool remains ready because the next admission evicts the oldest manifest first; returns `503` only when the spool cannot be inspected safely |
| `POST /v1/jobs` | Main only | Fetch one fixed Blogger Atom feed and return a temporary metadata manifest |
| `DELETE /v1/jobs/{job_id}` | Main only | Delete the exact manifest after durable D1 acknowledgment |

### Authentication

Health and readiness checks require Cloudflare Access service-token headers. Every job creation and acknowledgment request additionally requires HMAC-SHA256 request authentication:

- `CF-Access-Client-Id`
- `CF-Access-Client-Secret`
- `X-Testagram-Timestamp`
- `X-Testagram-Nonce`
- `X-Testagram-Signature`

The HMAC canonical value is the uppercase method, escaped URL path, Unix timestamp, nonce and SHA-256 digest of the exact request body, joined with newline characters. Timestamp skew is limited to five minutes; a nonce cannot be replayed during that window. The shared HMAC key and Cloudflare Access credentials remain server-side and are never sent to Flutter, web clients, Blogger or Actions Rank. Main calls `/readyz` with Access headers only; it signs `POST /v1/jobs` and `DELETE /v1/jobs/{job_id}` using the HMAC headers.

### Job request

`POST /v1/jobs` accepts only a closed JSON object containing:

- `job_id`: 16–96 characters, stable for the job.
- `blog_id`: numeric Blogger blog ID, 5–30 digits.
- `etag` and `last_modified`: optional conditional-feed validators.

The worker does not accept arbitrary feed URLs, owner IDs, access tokens, OAuth credentials, cookies or private post content.

### Manifest response

The worker returns the exact job/blog IDs, creation and expiry timestamps, optional ETag/Last-Modified validators, and at most 20 candidate records. Each candidate contains the Blogger post ID and canonical HTTPS post URL, title, author, optional published/updated timestamps, `has_video: true`, and a SHA-256 content hash.

The manifest deliberately contains no video URL, thumbnail URL, owner ID, OAuth token or binary data. Candidate metadata is untrusted input. Main must resolve the exact `blogger_post_owners` and `connected_blogs` records, recheck ADMIN/AUTHOR access and profile privacy, fetch the blog and exact post through the member-owned Blogger grant, and verify the post ID, canonical URL, LIVE/public state and native Blogger video markup before promoting anything into the D1 catalogue.

### Acknowledgment

Main calls `DELETE /v1/jobs/{job_id}` only after every accepted candidate has been written to the bounded D1 candidate queue. The request body is empty and the same Cloudflare Access plus HMAC authentication is required. A successful response is `204` and deletes the exact worker manifest. If D1 admission is full or incomplete, Main does not acknowledge the manifest; the same job can be retried until its expiry.

## Hard limits

| Boundary | Limit |
|---|---:|
| Request body | 16 KiB |
| Blogger Atom feed body | 2 MiB |
| Manifest response | 256 KiB |
| Candidates per manifest | 20 |
| Feed entries parsed | 100 |
| Worker manifest TTL | 4 hours maximum |
| Default worker spool | 10 MiB / 100 files |
| Worker feed fetches | 12 per hour globally |
| Per-blog worker cooldown | 15 minutes |
| Worker fetch concurrency | 1 |
| Blogger fetch timeout | 12 seconds |
| HMAC timestamp skew / nonce replay window | 5 minutes |
| Main-side ingestion dispatch | At most 6 jobs/hour globally; 30-minute per-blog cooldown |
| Main pending candidate queue | 500 metadata records maximum |
| Main-side candidate verification batch | 10 records maximum |

The worker fetches only the fixed HTTPS Blogger feed origin and rejects redirects. It downloads zero video bytes. It does not proxy playback, transcode, generate HLS/DASH, write to D1 or connect to PostgreSQL.

The spool is a dedicated directory on the VPS persistent `/data` volume, but its contents are temporary scratch metadata only. `/readyz` must remain `200` while this spool is readable even when at its byte/file ceiling; otherwise Main would stop dispatching and FIFO eviction could never run. It cleans expired/invalid spool entries before reporting usage and returns `503` only when safe spool inspection fails. Blogger remains the durable store for posts and video bytes; Main's D1 remains the durable application index. The spool has restrictive permissions, atomic manifest writes, byte/file quotas and cleanup at startup, before admission and every 15 minutes. Expired manifests and acknowledged manifests are deleted immediately. If a new manifest would exceed the byte or file ceiling, the worker evicts the oldest unexpired manifest first (FIFO), continuing oldest-to-newest until the new manifest fits. An evicted, not-yet-acknowledged candidate can be rediscovered from Blogger; no Blogger post, media object, D1 record, account, or unrelated VPS directory is deleted. The four-hour TTL is the crash-safe upper bound, not a target retention period.

## Failure and fallback behavior

- If the worker is unconfigured, stopped, paused, rate-limited or unreachable, Main defers new discovery and continues serving already verified D1 feed entries.
- A temporary feed error never deletes a previously verified public post.
- If D1 queue capacity is exhausted, Main leaves the manifest unacknowledged and retries later. If the temporary VPS spool must evict that oldest manifest under storage pressure, Main can rediscover the candidate from Blogger; it never deletes D1 records, Blogger posts or media to free worker storage.
- Main's existing scheduled Blogger synchronization remains authoritative and independent of the optional worker.
- Public video playback always resolves to the member-owned Blogger origin. Worker URLs and temporary spool paths never enter public feeds.

## Deployment boundary

Only the isolated `cmd/video-feed-ingest` worker may run on the optional VPS. The retired general-purpose Go API, PostgreSQL, MinIO, identity/session, notification and federation services are not production dependencies.

The worker should run behind Cloudflare Access/Tunnel with loopback-only host ingress, a non-root UID, read-only container root, no Linux capabilities, bounded CPU/RAM/PIDs/logs and a quota-controlled scratch directory. Build immutable images on GitHub-hosted runners and deploy by digest. Never put HMAC keys or Access service credentials in source control, image layers, client builds or logs.

No broad Docker volume pruning, database cleanup, root-filesystem cleanup, or removal of historical user data is part of this worker's lifecycle. Only files inside the dedicated worker spool are eligible for expiry, acknowledgment deletion, or oldest-first FIFO eviction. The VPS is an optional ingestion/staging component only; it is not a permanent media origin or a competing Testagram backend.

## Acceptance

A production enablement requires evidence for: HMAC and Access authentication; nonce replay rejection; fixed-origin Blogger fetch and redirect rejection; request/feed/manifest bounds; one-job and per-blog rate limits; spool quota and four-hour expiry; exact D1 acknowledgment deletion; Main-side ownership/privacy/post revalidation; graceful fallback when the VPS is stopped; and preservation of Blogger-native playback. A green Go build alone is not end-to-end acceptance.
