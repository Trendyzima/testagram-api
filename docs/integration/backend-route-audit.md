# Backend route audit

**Audit basis:** `Trendyzima/Testagram-backend-` `main`, `cmd/api/main.go`, plus the route handlers listed below. This is a source-registration audit, not proof that production DNS or a deployed runtime is healthy.

## Corrections made to the API contract

- `GET /healthz` returns `text/plain` (`ok\n`), not JSON.
- `GET /readyz` returns `text/plain` (`ready\n`) when PostgreSQL is reachable and a plain-text 503 otherwise.
- `GET /api/feed/home` accepts `following_only` (boolean), `before` (opaque cursor) and `limit` (1–50, default 20). The previous `filter`/`cursor` names and 100-item bound were wrong.
- `GET /api/search` accepts `q` (2–120 characters), `kind` (`all|people|posts`), `limit` (1–50) and `media_only`. Authentication is optional for public search results.
- Follow state and unfollow are target-scoped: `GET|DELETE /api/social/follows/{target_user_id}`; follow creation is `POST /api/social/follows` with `target_user_id`.
- The Backend registers `POST /api/social/posts` for main-feed post creation. It requires an `Idempotency-Key` header and JSON `content` plus `visibility`. This is distinct from `/api/threads`. The Flutter README's statement that `/api/posts` is absent refers to a different path; use the registered `/api/social/posts` route after Flutter integration tests are added.
- Backend errors use the envelope `{ ok: false, data: null, error: { code, message }, request_id }`; the request ID is also returned in `X-Request-ID`.
- The TypeScript SDK now reads the nested Backend error message and request ID.

## Route promotion policy

`contracts/route-inventory/backend-public-routes.json` inventories static client-facing route registrations. Entries marked `contracted` have OpenAPI path/method coverage. Entries marked `registered-only` are known to exist in Backend source but are **not yet approved as stable client contracts**. Do not call them from Flutter or expose them in generated SDKs until DTOs, authorization, error behavior and tests are audited.

The inventory check clones Backend main during CI and fails if:
1. a static public route is added or removed without updating the inventory;
2. an inventoried route no longer exists in Backend source;
3. a route marked `contracted` is missing from OpenAPI; or
4. the dynamic authentication route registration changes without an explicit audit update.

## Flutter-used operations promoted from registered-only

The current Flutter client calls the following surfaces. They have now been promoted into OpenAPI with handler-derived request bounds, response envelopes, authentication requirements, privacy behavior, and principal status codes:

- Capability dispatch: `POST /api/capability` (generic capability-specific data remains extensible; new clients should prefer first-class routes).
- Polls: `GET|POST /api/social/polls`, `GET /api/social/polls/{poll_id}`, and `POST /api/social/polls/{poll_id}/vote`.
- Post detail and interaction listing: `GET /api/social/posts/{post_id}` and `GET /api/social/posts/{post_id}/interactions/{kind}`.
- Profiles: `GET /api/social/profiles/{user_id}`, `GET /api/social/profiles/{user_id}/connections`, and `GET /api/social/profiles/{user_id}/posts`.
- Threads: `POST /api/threads/{thread_id}/likes/toggle`, `POST /api/threads/{thread_id}/reposts/toggle`, `POST /api/threads/{thread_id}/bookmarks/toggle`, and `POST /api/threads/{thread_id}/media`.

These DTOs are based on the pinned Backend handlers, not guessed from UI models. The route inventory is method-specific; adding a route with a different HTTP method still requires a separate contract entry.

## Registered-only route disposition

All 30 remaining registered-only registrations now carry an explicit audience classification and rationale in `contracts/route-inventory/backend-public-routes.json`. They are not 16 missing Flutter features. The CI route audit fails if a registered-only route lacks a reviewed disposition or is accidentally added to public OpenAPI.

| Disposition | Routes | Reason they remain outside Flutter OpenAPI |
|---|---|---|
| `not_client_adopted` | `POST /api/iptv/social`; social drafts: `GET|POST /api/social/drafts`, `GET|PUT|DELETE /api/social/drafts/{draft_id}`; stories: `GET|POST /api/social/stories`, `GET|DELETE /api/social/stories/{story_id}`, `PUT|DELETE /api/social/stories/{story_id}/reaction`, `POST /api/social/stories/{story_id}/views` | These native social routes are registered but not yet stable public SDK contracts. API PRs #239/#241 must finish DTO, ownership, visibility, audience, idempotency and error semantics before Flutter adoption. IPTV social also needs its own product/privacy review |
| `staff_only` | `GET /api/admin/moderation/appeals`, `POST /api/admin/moderation/appeals/{appeal_id}/decision`, `POST /api/admin/moderation/reports/{report_id}/action` | Staff-only moderation operations require an authenticated staff principal, assigned moderation permission and step-up/MFA; they are not ordinary user APIs |
| `cross_organ_protocol` | `GET /api/replication/public/{origin}/{entity_type}/{entity_id}` | Replication projection belongs to a cross-organ protocol, not the public product SDK |
| `provider_callback` | `POST /api/wallet/mpesa/callback`, `POST /internal/mail/bounce` | Provider/Worker callbacks are authenticated and verified by their own ingress protocols, not user sessions |
| `operational_probe` | `GET /health`, `POST /internal/tv/health` | Operational probes are not product APIs; `/healthz` is the documented public liveness endpoint |
| `internal_service` | CDN origin, edge recovery, Data Centre media bridge and TV catalogue routes | These are service-to-service operations with dedicated credentials and object/owner authorization. The media-quarantine route is on the private listener and is excluded from the public inventory |
| `legacy_alias` | `GET /v1/feed/home`, `GET /v1/feed/public` | Canonical Flutter operations are already contracted as `/api/feed/home` and `/api/feed/public` |

The route inventory and contract tests also verify that Flutter does not call any of these registered-only operations. New client features should be promoted only after the handler's request/response DTO, ownership/privacy rules, error states and Flutter tests are present. Do not promote a callback or internal route merely to make the registered-only count zero.

## Remaining source-level work

This promotion establishes a stronger client contract baseline, but it does not replace handler-level integration tests against a running Backend. In particular, the generic capability response remains extensible, media URLs/headers are viewer-scoped, and the live runtime must still be tested for auth, privacy, pagination, conflict, rate-limit and dependency-failure behavior. The route audit is source-level evidence, not production availability evidence.
