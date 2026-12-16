# Main Worker API capability and readiness matrix

**Source-audited** means the route/behavior exists in the reviewed Main source. **Contracted** means a versioned schema/OpenAPI definition exists in this repository. Neither proves live Blogger account acceptance, real Android playback or production deployment.

| Capability | Main route / contract | Owner | Status | Boundary / acceptance |
|---|---|---|---|---|
| Public Blogger video discovery | `GET /api/public/videos` | Main | Source-audited; Blogger-only behavior in Main PR #512 | Public feed is limited to member-owned public Blogger posts; no YouTube inventory or private posts |
| Blogger playback resolution | `GET /api/public/blogger-video?postKey=...` | Main | Source-audited; playback schema in API PR #247 | Direct Blogger CDN URL only after MIME/signature and byte-range verification; otherwise exact tokenized Blogger player with no-store |
| Image ingestion | `POST /api/media/upload` | Main | Source-audited | Bounded member-authorized image bytes to Gmail API Mail2Blogger; exact draft and hosted image must be reconciled |
| Video upload preparation | `POST /api/media/upload-session` | Main | Source-audited | Metadata-only Blogger draft and exact editor handoff; `binaryUploaded:false` until the member uploads in Blogger |
| Upload reconciliation | `GET /api/media/upload-status` | Main | Source-audited; status schema in API PR #247 | Owner/blog-scoped idempotency; no duplicate sends or drafts after unknown outcomes |
| Blogger draft discovery/sync | `GET /api/media/blogger-drafts`, `POST /api/media/draft-sync` | Main | Source-audited | Exact creator, connected blog, marker and post ID must match |
| Verified media library | `GET /api/media`, `POST /api/media/batch` | Main | Source-audited | Returns owner-verified Blogger references; caller-supplied arbitrary URLs are not proof of ownership |
| Mail2Blogger settings | `GET/PUT/DELETE /api/media/mail2blogger-settings`, `DELETE /api/media/mail2blogger-authorization` | Main | Source-audited | Per-member Blogger address and Gmail authorization; credentials remain server-side |
| Public posts and feeds | `GET /api/public/posts`, `GET /api/public/feed` | Main | Source-audited | Shared public index across eligible member-owned blogs; visibility and ownership checks remain Main-owned |
| Testagram-authored YouTube uploads | `POST /api/youtube/uploads`, chunk/status routes | Main | Retired / HTTP 410 in Main PR #512 | No YouTube upload scope, upload session, binary transfer or fallback |
| External YouTube references | Read-only discovery only | Main | Separate optional feature | Not canonical media storage, not the Blogger-native video feed and not a playback fallback |
| Flutter public video playback | `BloggerVideoFeedScreen` | Flutter | Candidate PR #215 | ExoPlayer for verified direct Blogger CDN media; constrained Blogger-native player fallback for opaque token URLs |
| Flutter Google OAuth/session bridge | Mobile auth bridge | Main + Flutter | Pending | Required before authenticated mobile Blogger publishing can be claimed complete |
| Flutter Blogger media publishing | Shared Main media lifecycle | Main + Flutter | Pending | Native composer must use the same owner-scoped upload-session, Blogger editor handoff, exact sync and verified asset DTO |
| API contract governance | `contracts/schemas/blogger-media-*.json`, `blogger-video-playback-v1.schema.json` | API | Candidate PR #247 | Schema/OpenAPI/SDK only; no runtime gateway |
| ActivityPub export | Federation protocol package + Main integration | Federation + Main | Protocol library present | Export eligible public verified Blogger references only; never copy media bytes |
| CDN delivery compatibility | Blogger URL/range/token fixtures | CDN | Compatibility-only | No deployed CDN origin, byte proxy, object store, cache or HLS/DASH data plane |
| Private media | Private messages, encrypted communities, followers-only content | Main | Fail closed | Public Blogger URLs are not private storage; do not attach them |

## Release gates

1. Merge the reviewed Main Blogger-only video pipeline and API playback schema after current-base CI.
2. Merge Flutter's Main-backed public feed/player after Flutter analyze, unit tests and Android build.
3. Complete the Flutter Google OAuth/session bridge and native Blogger publishing integration.
4. Demonstrate real image Mail2Blogger delivery and exact Blogger draft reconciliation.
5. Demonstrate real Blogger editor video upload, exact post synchronization and web/Android playback including seek/range, fullscreen and recovery.
6. Run six-repository immutable-pin CI and verify Federation/CDN remain metadata/compatibility-only.
7. Deploy only through Main's reviewed production workflow; monitor the live Worker and real device/provider behavior.

A green schema, source test or build is not live Blogger acceptance and is not proof of production deployment.
