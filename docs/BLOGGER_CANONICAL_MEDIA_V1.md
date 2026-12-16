# Blogger canonical media contract v1

Status: source-audited client contract proposal. It describes Main Worker routes currently present on `main`; it does not claim live Blogger acceptance or production deployment.

## Repository ownership

- `blogger-and-GitHub-` is the sole public product API runtime, identity/authorization authority, D1 owner, Blogger integration and media lifecycle coordinator.
- Every member's own connected Blogger blog is the canonical binary host. A shared Testagram Blogger account is never used for creator uploads.
- `testagram-flutter-client-` consumes Main's public routes and renders verified assets. It has no Blogger credentials or direct provider API calls.
- `testagram-api` owns schemas, OpenAPI, SDKs, compatibility checks and immutable source pins; it is not a runtime.
- `actions-rank` owns cross-repository CI assertions and pins; it is not a runtime or ranking API.
- `federation` supplies ActivityPub protocol primitives. Main owns identity, consent, visibility, storage and delivery.
- `cdn-` is compatibility/fixture tooling only in this owner-directed six-repository architecture. It is not deployed as a media origin, byte proxy or storage service.

## Exact Main Worker routes observed in source

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/media/upload-session` | Creates a metadata-only Blogger draft for an image or video and returns the exact editor handoff. No media bytes are uploaded by this request; `binaryUploaded` is false. |
| POST | `/api/media/upload` | Bounded JPEG/PNG/GIF Mail2Blogger image ingestion using the member's Gmail grant and encrypted Mail2Blogger address. |
| GET | `/api/media/upload-status?key=...` | Reconciles the owner-scoped upload job; returns a verified media asset only after Blogger verification. |
| GET | `/api/media/blogger-drafts?blogId=...` | Lists drafts from a connected, writable member blog. |
| POST | `/api/media/draft-sync` | Fetches one exact owned Blogger post, verifies direct Blogger media or the native Blogger video player, indexes assets and links the upload job. |
| POST | `/api/media/batch` | Re-verifies owner/blog-bound media asset IDs before attachment. |
| GET | `/api/media?blogId=...` | Returns the member's verified Blogger media library. |

## Wire DTO compatibility

The public asset DTO deliberately mirrors Main's existing snake_case response fields:
`id`, `blog_id`, `media_url`, `filename`, `mime_type`, `bytes`, `alt_text`, and optional dimensions/duration/timestamp.

Do not invent camelCase aliases, client-supplied `ownerId`, a `provider` field absent from the response, or a client-controlled visibility flag. Ownership is established by the authenticated Main session and the connected-blog row. A client-supplied media URL is never proof of ownership.

The editor upload-session response is a separate DTO. `binaryUploaded` is explicitly false: Main creates a metadata-only draft using Blogger API v3, and the member must finish uploading the selected image or video through Blogger's supported native editor. The returned post ID and marker are used to synchronize that exact draft later. This is a guided editor handoff, not an in-app binary upload. For supported small JPEG/PNG/GIF images, clients may instead use `/api/media/upload` to deliver an attachment through the member's Gmail-authorized Mail2Blogger route.

## Blogger provider rules

1. Blogger API v3 `posts.insert` creates a post resource; its documented request is JSON and does not define a binary media-upload protocol. Never send raw video bytes to an assumed `posts.insert` upload endpoint.
2. Blogger Help documents uploading videos from the Blogger editor. Testagram prepares the exact draft, opens it in Blogger, and later synchronizes the same post.
3. Mail2Blogger is used for supported image attachments only. Gmail's successful send receipt is not Blogger storage acceptance. The exact draft and hosted image must be reconciled and verified.
4. Blogger may optimize uploaded images; Testagram records the verified provider URL and metadata, not a second copy of the original bytes.
5. Direct verified Blogger CDN video URLs play in the native browser/Android media player. A tokenized `www.blogger.com/video.g?token=...` remains the provider-owned native player; never scrape it into an invented MP4 URL.
6. YouTube is not required for Testagram-authored media upload, storage, feed playback or fallback. An external YouTube source, if retained as an explicitly separate import/discovery feature, is not a Testagram media asset and must never be substituted for a missing Blogger video.

## Publishing and privacy

- A newly uploaded media draft becomes the canonical Blogger post: Main patches that exact owner-verified draft with final text and media, then publishes that same post ID. Do not create a second post for the caption.
- Existing Blogger media is attached only after owner/blog verification; its original Blogger post is not modified.
- Blogger-hosted media is public-origin. Private messages, encrypted conversations, private communities and followers-only media fail closed. Do not label a public Blogger URL as private.
- D1 stores ownership, upload lifecycle, source-post links and verified media references only. It never stores the image/video bytes.
- Federation exports only verified public references after Main's consent and visibility checks. CDN compatibility code never stores or proxies the bytes.

## Acceptance requirements

- Main's mobile auth/session bridge must authenticate Flutter to the same identity and authorization authority as web before Flutter calls these routes.
- A real connected-blog selection is derived from Main's authenticated `/api/me` response, not guessed or supplied without server validation.
- A metadata-only editor session must never be shown as completed media ingestion while `binaryUploaded=false`; it remains pending until the exact Blogger draft is synchronized and the media URL is verified.
- The scheduled Main Worker reconciles uncertain Mail2Blogger deliveries independently of browser/mobile polling. Client polling is an acceleration and status-display mechanism, not the sole recovery path.
- Retry of the same owner/blog/file request reuses its idempotency key; ambiguous upload outcomes reconcile before any new draft/email is created.
- Image acceptance proves Gmail delivery, exact Blogger draft discovery, exact image URL verification and media library registration.
- Video acceptance proves exact draft ID, native-editor upload, exact post synchronization, video/player verification and asset registration.
- The same asset ID is consumed by Flutter and web.
- Android uses ExoPlayer through Flutter `video_player` for direct Blogger CDN video; use a constrained trusted Blogger WebView only for tokenized native player references.
- Real Android playback must test seek, fullscreen, pause/resume, orientation/lifecycle, buffering recovery and offline/error recovery. A mocked controller is not live acceptance.


## Native playback response

Main `GET /api/public/blogger-video?postKey=...` returns the versioned `blogger-video-playback-v1.schema.json` contract:

- `playerMode=native` is returned only for a direct Blogger CDN URL that passed media signature/MIME verification and an HTTP byte-range probe. `rangeVerified` must be `true`; web uses HTML5 video and Android uses ExoPlayer.
- `playerMode=blogger_native` preserves the exact opaque `www.blogger.com/video.g?token=...` player URL. `rangeVerified` is `false`; clients must render Blogger's own player rather than inventing a direct file URL.
- The public video feed contains Blogger-origin videos only. Optional read-only external YouTube discovery remains outside this native media contract; it is not a storage or playback fallback.
