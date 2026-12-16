# Blogger canonical media contract v1

Status: integration contract proposal; not production acceptance.

## Authority

- `blogger-and-GitHub-` is the only runtime that authenticates the member, discovers the member's connected Blogger blogs, orchestrates upload/reconciliation, verifies ownership, and attaches assets to posts.
- Each member's own authorized Blogger blog is the canonical binary host. Never upload a member's media to a shared platform-owned Blogger blog.
- `testagram-api` owns this versioned DTO/schema and client-facing compatibility rules only. It does not upload, store, proxy, or authorize media.
- Flutter and web clients use the same Main API lifecycle and consume the same verified asset representation.
- `actions-rank` validates producer/consumer behavior and pins immutable revisions; it is not a runtime.
- `federation` carries only eligible public references and attribution; it never copies or re-hosts Blogger bytes.
- `cdn-` is compatibility/validation tooling for this Blogger-origin architecture, not a competing permanent media origin or a mandatory video byte proxy.

## Lifecycle

1. Client selects local files and requests upload preparation from Main with the selected connected blog and an idempotency key.
2. Main validates file signature, MIME, size, account ownership, connected-blog role, quota and visibility policy. It creates an owner/blog-scoped upload job.
3. Images use the documented Mail2Blogger route. Gmail acceptance is not success; Main must reconcile the unique draft marker and verify the exact Blogger-hosted image.
4. Videos use Blogger's native editor flow. Main prepares a metadata-only draft and returns the exact edit handoff. The member completes the binary upload in Blogger. Main then synchronizes the exact post and verifies the Blogger native player or direct Blogger CDN video reference.
5. Only a verified asset in `ready` state can be attached to a public post. A prepared draft, local object URL, Gmail receipt, unverified URL, or stale upload response is never an asset.
6. Main emits the same verified asset DTO to web and Flutter. Ranking indexes the post reference; Federation exports only eligible public references.
7. Deletion and visibility changes are reconciled by Main. Any delivery cache is disposable and must be purged; it is never canonical storage.

## Playback

- Direct Blogger CDN video URLs are validated HTTPS references and are played by the platform's native media element: HTML5 `<video>` on web and the Flutter `video_player`/platform player on Android.
- Blogger `https://www.blogger.com/video.g?token=...` is a provider-owned native player. Preserve the exact validated tokenized player URL and render it as a trusted Blogger iframe on web. Do not rewrite it to YouTube, Vimeo, a Worker byte proxy, or an invented direct file URL.
- Android may use the platform WebView for this provider-owned iframe only when no direct Blogger CDN video URL is exposed. It must not scrape the token iframe to invent a byte URL.
- Preserve byte-range requests, seeking, fullscreen, inline playback where supported, buffering/error states, and explicit retry. Never count a player iframe HTTP 200 as proof that video bytes are range-streamable.
- YouTube is not a required dependency, storage provider, upload destination, player, or fallback. A YouTube reference must never be substituted for missing Blogger media.

## Privacy boundary

Blogger-hosted media references are public-origin assets. Do not attach them to private messages, encrypted conversations, private communities, followers-only posts, or other access-controlled content unless the product implements a separate genuinely private storage and delivery design. This contract marks ready Blogger assets as public. A request for private media must fail closed; do not pretend that hiding a URL makes a public Blogger asset private.

## Required acceptance evidence

- Same Google identity and member-owned connected blog are enforced server-side; email string matching alone is insufficient.
- Duplicate retries with the same owner/blog/file fingerprint return the same job and do not send duplicate Mail2Blogger messages or create duplicate video drafts.
- Images become ready only after exact Blogger draft and hosted image verification.
- Videos become ready only after exact Blogger post synchronization and native player/direct media verification.
- The same asset ID is consumed by web and Flutter; no client supplies arbitrary media URLs as proof of ownership.
- Web HTML5 and Android native playback are tested with a real Blogger-hosted video, including seek/range, fullscreen, buffering recovery, and deletion/visibility revocation behavior.
- CI/source-contract checks, live Blogger account acceptance, and production deployment are reported separately.
