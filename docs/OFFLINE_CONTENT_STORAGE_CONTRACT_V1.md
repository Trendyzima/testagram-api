# Blueski offline content storage contract v1

## Product requirement

Each supported client provides a maximum 2 GiB device-wide offline-content budget for explicitly saved public content. This is one budget per device, not 2 GiB per feed, account, repository or media type. The client must report actual usage and enforce the cap locally. Browser/device quotas may be lower; the client must show the effective limit and must never claim a 2 GiB allocation was granted when the platform denied it.

## Eligible content

- Public post metadata and a bounded feed snapshot.
- Public photos, thumbnails, audio and videos that the origin permits the client to download.
- Content the user explicitly chooses to save, plus a small bounded read-only feed snapshot for offline browsing.
- Feed snapshots expire after seven days unless refreshed.

## Excluded content

- Private posts, private messages, access tokens, OAuth grants, session cookies, drafts, unpublished Blogger content, and pending mutations.
- Content whose privacy or authorization cannot be proven public.
- Provider-controlled cross-origin embedded players where the provider does not expose downloadable bytes or a supported offline API.

## Storage and eviction

- Device-wide maximum: 2 GiB (2,147,483,648 bytes).
- Maximum individual media item: 512 MiB.
- Keep app-shell/runtime assets outside the user media allowance and under their own strict cache bounds.
- Track byte size, content type, account scope, save time and last access.
- When additional space is needed, evict least-recently-used offline items first. Do not evict an item while it is being read or downloaded.
- Write downloads to a temporary file/blob and publish them atomically only after size and content-type validation.
- Failed or interrupted downloads must not leave partial files marked as saved.
- Storage usage is derived from actual stored bytes, not advertised file sizes alone.

## Account and privacy boundaries

- Public media may be stored locally but records must remain partitioned by the signed-in account that saved them.
- On account switch, never attribute the previous account's personalized feed snapshot to the new account.
- Sign-out must remove active account/session pointers. User-initiated clear offline content removes local saved content. Account-specific deletion may remove that account's cache.
- Do not cache authenticated API responses in a shared service-worker cache. Never queue offline writes as successful operations.

## Web

- Use IndexedDB for feed snapshots and explicitly saved media blobs.
- Request persistent browser storage when supported, but treat it as best-effort.
- Inspect browser storage estimate and report the actual browser quota when available.
- Use CORS, credential-free requests and reject redirects for public media. Opaque responses cannot be validated and must not be stored.
- Respect the browser's actual quota and storage eviction behavior. The 2 GiB figure is an application ceiling, not a browser allocation guarantee.

## Flutter / Android

- Store saved media in the app-private files directory, not secure key/value storage.
- Keep metadata and media records account-scoped.
- Enforce the 2 GiB budget and 512 MiB item cap while streaming, not only from Content-Length.
- Use atomic temporary-file promotion, LRU eviction, offline playback for supported downloaded video formats, and explicit storage management.
- Secure storage remains for credentials and small metadata only; never store large media blobs there.

## API, CDN, federation and ranking

- Main remains the authority for post visibility, ownership, feed eligibility and media URL policy.
- API contracts describe cacheability and privacy; they do not authorize private-content downloads.
- CDN compatibility must preserve correct MIME, byte-range, ETag and cache headers. Clients may save a complete public file only when the origin permits it.
- Federation items retain the source instance and canonical URL. Do not mirror media automatically or strip creator attribution.
- Ranking and Community Notes metadata may accompany a public snapshot, but private moderation data and internal signals must not be copied into offline client caches.
- The VPS video ingestion worker remains metadata-only and is not an offline media origin or permanent storage tier.

## Acceptance checks

1. A device never stores more than 2 GiB of managed offline content.
2. A single media file larger than 512 MiB is rejected.
3. Actual streamed byte counts enforce limits even when Content-Length is absent or incorrect.
4. LRU eviction frees space without deleting a file in active use.
5. Partial downloads are not visible as completed saved content.
6. Account switching never displays or attributes one account's private/personalized cache to another.
7. Private API responses, messages, credentials and mutations are never cached.
8. Public offline media plays without a network when the format is supported.
9. Browser storage denial/quota exhaustion is handled gracefully and reported accurately.
10. Feed snapshots restore read-only content while offline and expire after seven days.
11. User can inspect usage and clear offline content.
12. Cross-origin Blogger iframe content is marked as provider-controlled if it cannot be downloaded through an approved public media URL.

## Architecture note

This is a client-side resilience feature. It does not add a second media origin, new server-side media store, or a 2 GiB Cloudflare/VPS storage dependency. Existing Blogger member-owned media remains canonical; offline copies are local device cache only.
