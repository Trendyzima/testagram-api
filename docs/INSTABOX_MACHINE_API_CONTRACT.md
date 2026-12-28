# InstaBox machine API integration contract

**Purpose:** Document the provider control-plane API used by the Testagram video-staging repository for narrowly scoped machine inspection and worker operations. This is an external provider API, not a Testagram-owned product API. The provider's current API documentation and account permissions remain authoritative.

## Repository ownership

- `Trendyzima/Testagram-backend-` is the only repository allowed to perform machine-level inspection or operate the optional bounded Blogger metadata-ingestion worker.
- `Trendyzima/testagram-api` owns this written integration contract and the separate Main-to-worker HTTP/OpenAPI contract. It stores no provider credentials.
- `Trendyzima/actions-rank` validates repository contracts, integration events and acknowledgements. It is not a VPS runtime, must not execute arbitrary machine commands, and must not become a second deployment or control plane.
- Main Worker/D1 remains the product runtime and durable state authority. The VPS remains optional and metadata-only.

## Provider API origin and machine identity

Default provider origin: `https://api.instabox.sh`.

The backend resolves the machine by the configured GitHub Actions variable `INSTABOX_MACHINE_NAME` (default `testagramdb`) through the provider's machine inventory. Do not hard-code a machine ID in source or infer one from a display name. Require exactly one matching machine and validate the returned ID before constructing a request path.

## Credential separation

| Secret | Intended use | Prohibited use |
|---|---|---|
| `INSTABOX_READONLY_API_KEY` | Machine inventory and machine-detail GET requests | Exec, lifecycle, deployment, backup or mutation endpoints |
| `INSTABOX_API_KEY` | Explicitly authorized machine exec calls with a fixed, reviewed command | Routine inventory where the read-only key is sufficient; printing/logging the key |
| `INSTABOX_BACKUP_API_KEY` | Dedicated backup operations only | General machine exec or application deployment |
| `INSTABOX_WATCHDOG_API_KEY` | Existing separately scoped watchdog/lifecycle automation, only where explicitly authorized | Video-worker deployment, arbitrary exec or substitution for the read-only key |

Never copy credential values between repositories, expose them to pull-request code from forks, print them in logs, or place them in image layers, artifacts, client builds or command output. The provider secret APIs are not readable by CI; workflows consume configured GitHub secrets without attempting to retrieve their values.

## Supported provider requests used by the integration

### 1. Read machine details by its unique name

`GET /v1/machines/{machine_name}` (the current provider API accepts a unique machine name in the `{id}` path parameter)

- Header: `X-API-Key: $INSTABOX_READONLY_API_KEY`
- Require the returned `name` to equal the configured name `lucky-tiger-0935`; validate the returned provider ID against `m_` plus 26 lowercase base32 characters.
- Read `state`, `desiredState`, `operationId`, `spec`, `storage`, `autoSuspendAfterSeconds`, `maxRunMinutes`, and runtime readiness metadata.
- For read-only inspection, proceed only when `state=running`; never wake, resume, start or otherwise change a machine during inspection.

### 3. Execute a bounded, reviewed diagnostic

`POST /v1/machines/{machine_id}/exec`

- Header: `Authorization: Bearer $INSTABOX_API_KEY`
- Content type: `application/json`
- Request contains exactly one non-empty `cmd` string or `argv` array of strings.
- Optional `timeoutSeconds` is bounded by the provider contract (1–600); the Testagram read-only inspection uses 90 seconds.
- The current read-only inspection is fixed in reviewed repository source. It checks host capacity, Docker availability, the named video-worker container's non-secret runtime settings, and local `/healthz` and `/readyz` responses. It does not read container environment variables, credentials, database contents or arbitrary files.
- A remote timeout or transport interruption has an unknown execution outcome; do not blindly replay a mutating command.

### 4. Lifecycle and backup APIs

Start, wake, resume, stop, delete, deploy and backup endpoints are not part of the read-only video-worker inspection. Any future lifecycle or backup workflow must use the separately scoped credential, respect provider desired-state and cooldown metadata, use provider-supported idempotency keys for mutations, poll the returned operation ID, and record a verified final state. No such mutation is authorized by this document.

## Application API between Main and the worker

This is a separate API from the provider machine API:

- Origin: `https://ingest.blueski.top`, protected by Cloudflare Access.
- Main calls `GET /readyz` before dispatch, `POST /v1/jobs` to request bounded metadata discovery, and `DELETE /v1/jobs/{job_id}` only after D1 durably accepts candidate metadata.
- Job POST and acknowledgment DELETE require Cloudflare Access plus HMAC-SHA256; readiness requires Cloudflare Access only.
- The worker fetches only the fixed public Blogger Atom feed, accepts no OAuth credentials or arbitrary URLs, returns at most 20 metadata candidates, stores manifests for no more than four hours, and downloads zero video bytes.
- Main revalidates ownership, exact post identity, visibility and Blogger-native video markup before D1 promotion. D1 remains durable; the VPS spool is disposable scratch.

See [VPS Video Ingest Contract v1](VPS_VIDEO_INGEST_CONTRACT_V1.md) and [the OpenAPI contract](../contracts/internal/openapi/vps-video-ingest-v1.yaml).

## Control-plane and deployment boundary

- Build immutable worker images in GitHub-hosted CI and deploy by digest only after the deployment procedure is separately approved.
- The provider exec channel is not a shell for arbitrary product operations. Do not run legacy API/PostgreSQL/MinIO stacks, migrations, broad Docker cleanup, or media-serving services.
- The only approved VPS workload is the isolated metadata-only Blogger video-feed worker.
- If the machine is unavailable, Main continues serving already verified D1 data and Blogger-native playback. Discovery pauses; the platform does not fail over all product operations to the VPS.
- A green provider API response, a successful exec, or a container running state alone is not proof of end-to-end ingestion acceptance.
