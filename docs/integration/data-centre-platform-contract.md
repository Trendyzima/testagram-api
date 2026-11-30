# Data Centre private platform API conformance report

**Provider:** `Trendyzima/Testagram-data-centre-`  
**Listener:** private `:8095` (`PLATFORM_ADDR`)  
**Provider OpenAPI:** `contracts/upstream/datacentre/internal-platform.openapi.yaml`  
**Reviewed provider mainline:** `a253d9a9a92e69f1e61113a6ffc2c35e990e01c6`  
**Status:** provider method, response and validation behavior match the pinned OpenAPI for the inspected routes. Backend now has a typed private platform client, deployment token synchronization and a best-effort native-mail acceptance event producer. This is partial source integration, not production acceptance; DB-backed provider success/outage coverage is now merged and CI-green, while a live deployed call and selective feature-flag/audit producer integration remain open.

## Verified provider behavior

| Path | Contract | Source evidence |
|---|---|---|
| `GET /healthz` | 200 plain-text liveness | Explicit GET guard |
| `GET /readyz` | 200 or 503 based on PostgreSQL readiness | Explicit GET guard and database ping |
| `GET /metrics` | 200 Prometheus text | Explicit GET guard |
| `POST /v1/config/set` | Bearer-authenticated JSON; 204 on success | Explicit POST guard, strict decoder, constant-time bearer comparison, 204 response |
| `GET /v1/config/{key}` | Public and enabled config only | Explicit GET guard; key validation and public/enabled SQL predicate |
| `POST /v1/events` | Bearer-authenticated JSON; 204 on success | Explicit POST guard; event name bounds and object-only properties |
| `POST /v1/audit` | Bearer-authenticated JSON; 204 on success | Explicit POST guard; non-empty action/resource fields and object-only metadata |

The provider requires `PLATFORM_INTERNAL_TOKEN` at startup and rejects values shorter than 32 non-whitespace characters. Request bodies are bounded to 1 MiB, unknown JSON fields and trailing JSON values are rejected, and authorization uses constant-time comparison.

## Tests present in provider mainline

`backend/services/platform/main_test.go` covers:
- method guards and `Allow` headers for all public handlers;
- bearer scheme and token validation;
- bounded, single-object JSON decoding and rejection of unknown/trailing fields;
- object-only event properties and audit metadata;
- key validation and length bounds;
- PostgreSQL-backed feature-flag write plus public read, event persistence and audit persistence;
- database-outage behavior for config, event and audit writes, which must return HTTP 503 rather than false success.

Data Centre PR #155 adds the database-backed acceptance. VPS CI supplies an isolated `TEST_PLATFORM_DATABASE_URL`, applies the existing `005_platform.sql` migration before Go tests, and executes the persistence/outage cases. The test skips locally when the dedicated DSN is absent; no production database is used.

## Backend consumer status — partial source integration

The current Backend mainline contains `internal/platformclient` for the **platform API** (`:8095`), separately from `internal/datacentreclient` for the **media lifecycle API** (`:8096`). The platform client validates private-network/HTTPS origins and a minimum 32-character token, rejects redirects, bounds timeouts and response size, and sends API-version and request-ID headers. Backend Compose exposes `PLATFORM_API_URL` and `PLATFORM_INTERNAL_TOKEN`; the deployment launcher synchronizes the server-only token into both runtime environments and includes valid-token/invalid-token probes.

`cmd/api/platform_events.go` currently publishes a best-effort `mail.delivery.accepted` event after native SMTP acceptance. Telemetry failure is intentionally non-blocking and cannot change the mail outbox result. The client also implements `SetFeatureFlag`, `GetPublicFeatureFlag` and `PublishAudit`, but no product call sites for those operations are currently wired.

Before this edge can be marked production-accepted:
1. Execute the protected deployment's positive/negative token probes against the same deployed Data Centre platform and Backend images; no live connection is inferred from source CI.
2. Add feature-flag/audit producer call sites only where an actual Backend-owned workflow needs them; do not make core posting/authentication fail when the platform service is unavailable.
3. Keep audit payloads free of credentials, JWTs, raw evidence, private post content and signed URLs; define best-effort versus durable-outbox semantics per event.

## Integration boundary

The platform service owns infrastructure configuration, platform event intake and audit intake. It is not the user/product API. It must not decide user identity, post visibility, media ownership, quota, retention or user authorization. The separate Data Centre media service and Backend `datacentreclient` must not be confused with this platform API.
