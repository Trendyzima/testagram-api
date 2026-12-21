# Video discovery candidate contract v1

## Purpose

The temporary InstaBox worker scans public blogspot.com-hosted Blogger Atom feeds and emits candidate metadata. It does not download video bytes, own Google credentials, or decide whether a video is eligible for Testagram's public feed.

Schema: [video-discovery-candidates-v1.schema.json](../contracts/schemas/video-discovery-candidates-v1.schema.json)

## Trust boundary

The worker output is untrusted input. Main must:
1. Resolve each blog ID to an existing connected_blogs row and its member owner.
2. Confirm the member's Blogger grant is still valid and the blog role is ADMIN or AUTHOR.
3. Re-fetch the exact post with the member's existing server-side Blogger grant.
4. Confirm the post ID, canonical URL, public/live status and native Blogger video markup match.
5. Re-evaluate profile privacy, blog privacy, disconnect/revocation and moderation/visibility.
6. Upsert the existing Blogger public-post/video index idempotently using the canonical blog ID + Blogger post ID (and owner binding).
7. Reject any worker-supplied identity, playback URL or thumbnail that cannot be independently confirmed.

Never trust a worker-supplied owner ID, author name, media URL, visibility flag or permission assertion. The worker schema deliberately has no owner ID or OAuth token.

## Operational limits

- At most 20 source feeds, 100 Atom entries per feed, 1.2 MB per feed and 24 MB total feed bytes.
- At most 3 concurrent feed requests, 12-second request timeout, and one candidate hint per blog (at most 20 records).
- Media bytes downloaded: exactly zero. This worker is metadata discovery, not a video mirror.
- Candidate output is a hint. Existing Main-side scheduled Blogger sync remains authoritative and can recover if InstaBox is unavailable.
- Worker job output must be size-limited before parsing. Reject unknown schema versions and malformed fields.

## Durability

D1 remains the permanent catalogue and cursor/pagination authority. Blogger remains the canonical public binary host. Worker scratch data and container layers are disposable; accepted metadata must be committed by Main before worker cleanup. An idle/stopped worker must not affect existing feed reads or playback URLs.

## Failure behavior

Partial source failures are reported per blog; they do not erase indexed posts. Main's normal scheduler remains the fallback. Only a completed, authoritative Main-side reconciliation may tombstone deleted/unpublished content. Temporary fetch errors never delete a catalogue entry.

## InstaBox cleanup contract

Run the scanner in a one-shot container with a read-only root filesystem, non-root UID, dropped Linux capabilities, no-new-privileges, memory/CPU/PID limits, bounded tmpfs and a hard timeout. The container exits with --rm. Keep no persistent volume mounted. Do not run broad Docker volume pruning. Remove only the exact worker image digest when it is no longer needed and only after checking it is not in use.
