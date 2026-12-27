# Federation discovery and profile API contract · v111

This contract is implemented by the Main Worker and consumed by the web and Flutter clients. Main owns local identity, visibility, moderation, feed composition and follow authorization. The protocol organ owns ActivityPub interoperability. Blogger remains the member-owned media origin. Remote Fediverse attachments remain at their originating instance.

## Authenticated discovery

### GET /api/federation/discovery?limit=20&offset=0

Requires the signed-in member session. The endpoint applies rate limiting, public visibility, deletion/moderation, block and accepted-follow filters. Results are bounded and deduplicated by canonical object URL, actor and instance.

Response envelope:

```json
{
  "posts": [],
  "count": 0,
  "limit": 20,
  "offset": 0,
  "hasMore": false,
  "nextOffset": null
}
```

Each post is a public ActivityPub object projected into the unified feed:

- `id`, `objectId`: stable remote object identifiers.
- `url`: validated canonical remote post URL.
- `actorUrl`: canonical remote actor URL.
- `author`, `handle`, `avatarUrl`: remote attribution and profile presentation.
- `title`, `published`, `labels`: public text and metadata.
- `likes`, `replies`, `reposts`, `liked`, `boosted`: interaction metadata.
- `personalized`, `source`: feed context; source is `federation`.
- `attachments[]`: validated canonical attachment references. Each reference carries `type`, `mediaType`, `url`, optional descriptive/dimension metadata, `storage:"remote-reference"` and `importRequired:false`.

Clients interleave these posts chronologically with member-owned Blogger posts. They must retain attribution and use the exact remote URL. Image previews may load directly from the remote origin; video/audio links open the originating media/player. Clients must not upload, mirror, proxy or persist remote bytes.

## Federation settings and following

### GET /api/federation/settings

Returns the signed-in member's local identity state, including `enabled`, `actorUrl`, `webfingerHandle`, `acceptFollowRequests`, `mediaStorage:"blogger"` and `metadataStorage:"cloudflare-d1"`.

### POST /api/federation/follow

Accepts `{"actorUrl":"https://remote.example/users/alice"}`. The remote actor is resolved and validated by Main; the remote server controls acceptance. Clients must not create a local account for the remote actor or display a follow as accepted before Main confirms the result.

## Curated instance discovery

### GET /api/federation/instances?domain={domain}

Only the fixed 15-entry worldwide discovery shortlist is accepted. Main normalizes the hostname and checks it against the server-side set, then probes live HTTPS instance/NodeInfo metadata. A static candidate is not a live-health assertion. The UI reports metadata reachability only; it does not promise uptime or complete ActivityPub interoperability. Peer lists are intersected with the same shortlist and are not recursively crawled.

The directory cap applies only to user-facing discovery. It does not restrict WebFinger actor resolution, inbox delivery, outbox delivery or replies to a known remote actor.

## Media and ownership invariants

1. A member's own media is uploaded to and remains on that member's own Blogger blog. The app never substitutes a central Testagram Blogger account.
2. A remote actor's attachments remain at the exact originating server URL with source attribution.
3. Main stores bounded actor/object/attachment metadata and authorization state only; it does not store remote media bytes.
4. CDN serves public static application assets only. Blogger and remote Fediverse media never pass through CDN cache/proxy routes.
5. The VPS is not a remote media origin or federation store.
6. The retired remote-media-to-Blogger import/status/complete endpoints return HTTP 410. Existing metadata rows are retained; no background importer or reconciliation job is active.
7. Private, followers-only, blocked, deleted or moderated objects are not returned as public discovery results.

## Compatibility expectations

The web and Flutter clients consume the same response shape. Missing optional profile/media metadata must degrade gracefully without suppressing the post text or breaking the Blogger feed. A remote host outage must not block local Blogger content. No client may rewrite a remote media URL to a Blueski/CDN/VPS URL.
