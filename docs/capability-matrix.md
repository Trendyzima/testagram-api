# API capability and readiness matrix

**Source registered** means the Backend `main` branch registers the route. **Contracted** means its path and method are represented in this repository's OpenAPI file. Neither status alone proves production deployment readiness. **Registered-only** operations must not be consumed by clients until DTO, auth and error semantics are promoted.

| Capability | Backend route | Owner | Contract status | Integration note |
|---|---|---|---|---|
| Liveness/readiness | GET /healthz, GET /readyz | Backend | Contracted | Plain-text responses |
| Home feed | GET /api/feed/home | Backend + Algorithm | Contracted | Testagram-native bearer JWT; following_only/before/limit |
| Legacy registration-consent ledger | POST /api/auth/registration-consent | Backend (historical compatibility only) | Registered-only | Consent recording does not create or authorize a canonical account and is not part of native sign-in. Native identity application, private evidence review, two-person approval and one-time provisioning are authoritative; retire this route after historical-client migration |
| Search | GET /api/search | Backend | Contracted | Optional auth; q/kind/limit/media_only |
| Main-feed post creation | POST /api/social/posts | Backend | Contracted | Idempotency-Key required; Flutter widget tests cover request shape; deployed Backend/PostgreSQL and staging read-back remain unverified |
| Post interaction summary | GET /api/social/posts/{id}/interaction-summary | Backend | Contracted | Viewer-specific state |
| Reactions/reposts/bookmarks | POST/DELETE /api/social/posts/{id}/reaction, /reposts, /bookmarks | Backend | Contracted | Mutation DTO/status audit continues |
| Replies | GET/POST /api/social/posts/{id}/replies | Backend | Contracted | Reply DTOs still provisional |
| Follow state/create/delete | GET/DELETE /api/social/follows/{target_user_id}; POST /api/social/follows | Backend | Contracted | Correct target-scoped path |
| Notifications | GET /api/social/notifications; POST /{notification_id}/read | Backend + Data Centre | Contracted | DTOs provisional |
| Push-device lifecycle | GET/POST /api/me/push-devices; DELETE /api/me/push-devices/{device_id} | Backend + Flutter | Contracted | Backend encrypts provider tokens at rest and supports account-scoped registration/list/revocation; Flutter's authenticated API client is present. FCM/APNs token acquisition, durable delivery worker, provider retries/invalid-token handling and real-device delivery remain unaccepted. |
| Threads list/create/read | GET/POST /api/threads; GET /api/threads/{thread_id} | Backend | Contracted | Separate product surface from main-feed posts |
| Profiles/connections/follow requests/blocks | /api/social/profiles/*, /api/social/follow-requests/*, /api/social/blocks* | Backend | Registered-only | Do not consume until schemas/auth are promoted |
| Polls/history | /api/social/polls*, /api/social/history | Backend | Registered-only | Handler-specific DTOs pending |
| Thread interactions/media | /api/threads/* interaction and media routes | Backend | Registered-only | Route exists; client contract pending |
| Media lifecycle | /api/media/upload-intent, PUT /api/media/upload, /complete, /delete, /attach, /private-download-url, /list | Backend + Data Centre + CDN | Registered-only | Flutter main-feed public-image client flow exists; real three-provider replication/read-back, private-media/CDN authorization and staging journeys remain release gates |
| TV health | GET /api/tv/health | Backend + Data Centre | Registered-only | Not a TV catalogue/player contract |
| Capability dispatcher | POST /api/capability | Backend | Registered-only | Allow-listed capability calls only; never generic arbitrary RPC |
| Username profile resolution | POST /api/capability (`testagram.social.profile.resolve`) | Backend | Candidate-only (#436) | Viewer-scoped username resolution; discoverability or accepted-follow required, and either-direction blocks return the same unavailable response |
| M-Pesa top-up status recovery | POST /api/capability (`testagram.wallet.mpesa.status`) | Backend | Candidate-only (#436) | Authenticated owner-scoped lookup by checkout ID or idempotency key; status is read from the Backend ledger, never inferred from the client prompt |
| Wallet transfer status recovery | POST /api/capability (`testagram.wallet.transfer.status`) | Backend | Candidate-only (paired with Backend #632) | Read-only lookup scoped to authenticated sender and idempotency key; supports restart-safe Flutter reconciliation without a second transfer |
| Native auth lifecycle | POST /api/auth/{signup,resend-verification,verify-email,login,refresh,logout,logout-all,forgot-password,reset-password} | Backend | Contracted | Public signup creates a pending account and transactionally queues a one-time email code plus verification link; resend rotates both capabilities; verification activates email ownership before password login. Testagram-native bearer sessions, rotating refresh, replay-family revocation and server-side logout. Live delivery, deployed staging smoke and Gmail inbox verification remain separate release gates. |
| Native identity verification | POST /api/identity/applications; GET /api/identity/applications/{application_id}; GET /api/identity/sessions/{session_id}; POST /api/identity/sessions/{session_id}/evidence/*; POST /api/admin/identity/*; POST /api/identity/applications/{application_id}/provisioning-token; POST /api/identity/applications/{application_id}/redeem | Backend + Data Centre | Contracted | Public/private routes and DTOs are in OpenAPI; Backend and Flutter implementation and contract tests exist. Live evidence-provider, email delivery, independent two-person review, provisioning and deployed staging acceptance remain release gates; staff MFA needs a real TOTP/passkey challenge. |
| Federation preferences | GET/PUT /api/me/federation | Backend + Federation | Registered-only | Separate privacy/security review |
| M-Pesa callback | POST /api/wallet/mpesa/callback | Backend | Webhook-only | Not a client SDK operation |
| Creator channel and upload lifecycle | GET/POST /api/video/channels; POST /api/video/uploads; GET /api/video/uploads/{video_id}; POST /api/video/uploads/{video_id}/publish | Backend + Data Centre | Contracted | Native-session protected; streaming private upload; owner-scoped status; explicit publish only after processing is ready. Backend proxy source CI passed; live media provider acceptance pending. |
| TV feed, HLS playback, views, likes and comments | GET /api/video/feed; /manifest; /hls/{file}; POST /view, /like; GET/POST /comments | Backend + Data Centre | Candidate-only (#552) | Keep Data Centre video listener private. Backend playback proxy and Flutter adoption are in review; signed HLS token and bounded segment streaming required. |
| TV catalogue, ads, marketplace, creator analytics, payouts, admin | No complete public client contract verified | Backend + Data Centre + CDN | Not contracted | Do not infer from private services or legacy UI |

## Promotion gate

Promote a registered-only route only after the owner supplies:
1. Handler and DTO references.
2. Strict OpenAPI request/response schemas.
3. Authentication and resource-level authorization tests.
4. Success, validation, conflict, rate-limit and dependency-failure behavior.
5. Contract tests and client failure-state tests.
6. Observability and rollback notes where operationally relevant.


## Cross-repository services

| Provider | Interface | API-repo evidence | Readiness |
|---|---|---|---|
| The Algorithm | Private `POST /v1/feed/rank` | Pinned upstream OpenAPI snapshot; Backend client and candidate validation documented | Provider and consumer interface implemented; staging test required |
| Data Centre platform | Private `/v1/config/*`, `/v1/events`, `/v1/audit` on port 8095 | Pinned provider OpenAPI snapshot and source conformance report | Backend's typed platform client, private Compose/env wiring and best-effort `mail.delivery.accepted` event producer are present in source; feature-flag/audit producer call sites, DB-backed provider 204/outage tests and live runtime acceptance remain open |
| Data Centre video | `/v1/videos*`, `/v1/channels*`, `/v1/feed` | Service catalogue only | Backend proxies user-facing video routes; creator publication uses the authenticated native session on the private Backend `/internal/video/media-assets/publish` bridge. The worker registration credential is private-register/revoke only and cannot publish. The bridge verifies the authenticated owner and atomically promotes the complete owner-scoped ready Data Centre asset set. Keep the internal route out of Flutter/public API SDKs. Cross-repo source changes are in Backend #679 and Data Centre #156; CI and live media/CDN acceptance remain required. |
| Data Centre notifications | `/v1/devices`, `/v1/notifications`, `/v1/stream` | Service catalogue only | No client SDK or promoted contract until exact handler DTOs are audited |
| CDN | `/v1/*`, HLS/DASH, media aliases, `/route`, restricted purge | Source-audited route contract | Go mainline disables caller-directed URL signing (HTTP 410) and uses trusted Backend-origin classification for public bytes plus forwarded viewer authorization for private bytes; deployed Backend validation, R2 Worker parity, DNS/TLS and live negative tests remain unverified |
| Federation | Public ActivityPub endpoints and private Backend activity/actor/worker-recovery interfaces | Pinned public OpenAPI + private OpenAPI + event schema snapshot, including authenticated worker status and dead-letter list/retry routes | Partial; transient inbox retries are separated from permanent rejections and recovery metadata is redacted; provider OpenAPI description still conflicts with registered inbox route, and public workers plus complete projection/interoperability remain gated |
| Flutter | Public Backend API consumer | Dart client package and public OpenAPI | Consumer integration is downstream; never expose internal APIs |

The complete ownership and source provenance live in [services registry](../contracts/registry/services.json) and [source lock](../contracts/sources.lock.json). See the [Data Centre conformance report](integration/data-centre-platform-contract.md), [CDN delivery contract](integration/cdn-edge-contract.md), and [downstream adoption guide](integration/downstream-adoption-guide.md).
