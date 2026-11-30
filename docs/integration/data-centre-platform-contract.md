# Data Centre private platform API conformance report

**Provider:** `Trendyzima/Testagram-data-centre-`  
**Listener:** private `:8095` (`PLATFORM_ADDR`)  
**Provider OpenAPI:** `contracts/upstream/datacentre/internal-platform.openapi.yaml`  
**Reviewed provider mainline:** `acf3911b63477cd9f4eee62e2c4c711c6e8ba4e4`  
**Status:** provider method, response and validation behavior match the pinned OpenAPI for the inspected routes. Backend now has a typed private platform client, deployment token synchronization and a best-effort native-mail acceptance event producer. This is partial source integration, not production acceptance; DB-backed provider success/outage coverage and a live deployed call remain open.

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
- key validation and length bounds.

## Remaining provider test gap

The current unit suite does not include a database-backed successful handler test asserting the exact `204 No Content` behavior for config, event and audit writes, nor a database outage integration test. Add these when a deterministic PostgreSQL test harness is available. Do not describe these untested cases as verified.

## Backend consumer status — partial source integration

The current Backend mainline contains `internal/platformclient` for the **platform API** (`:8095`), separately from `internal/datacentreclient` for the **media lifecycle API** (`:8096`). The platform client validates private-network/HTTPS origins and a minimum 32-character token, rejects redirects, bounds timeouts and response size, and sends API-version and request-ID headers. Backend Compose exposes `PLATFORM_API_URL` and `PLATFORM_INTERNAL_TOKEN`; the deployment launcher synchronizes the server-only token into both runtime environments and includes valid-token/invalid-token probes.

`cmd/api/platform_events.go` currently publishes a best-effort `mail.delivery.accepted` event after native SMTP acceptance. Telemetry failure is intentionally non-blocking and cannot change the mail outbox result. The client also implements `SetFeatureFlag`, `GetPublicFeatureFlag` and `PublishAudit`, but no product call sites for those operations are currently wired.

Before this edge can be marked production-accepted:
1. Add database-backed provider tests for successful 204 config/event/audit writes and database-outage behavior.
2. Execute the protected deployment's positive/negative token probes against the same deployed Data Centre platform and Backend images; the latest push-triggered Backend run skipped deployment, so no live connection is inferred.
3. Add feature-flag/audit producer call sites only where an actual Backend-owned workflow needs them; do not make core posting/authentication fail when the platform service is unavailable.
4. Keep audit payloads free of credentials, JWTs, raw evidence, private post content and signed URLs; define best-effort versus durable-outbox semantics per event.

## Integration boundary

The platform service owns infrastructure configuration, platform event intake and audit intake. It is not the user/product API. It must not decide user identity, post visibility, media ownership, quota, retention or user authorization. The separate Data Centre media service and Backend `datacentreclient` must not be confused with this platform API.
