# InstaBox machine API integration contract

**Purpose:** Define the external provider control-plane calls used by the bounded Testagram Blogger video-feed worker. InstaBox remains a provider, not a Testagram product backend.

## Repository ownership

- `Trendyzima/Testagram-backend-` owns machine inspection and the optional metadata-only worker.
- `Trendyzima/testagram-api` owns this provider contract and the separate Main-to-worker OpenAPI contract. It stores no provider credentials.
- `Trendyzima/actions-rank` validates the cross-repository contract; it does not operate the VPS or execute machine commands.
- Main Worker/D1 remains the sole product runtime and durable state authority.

## Machine identity

Provider API origin: `https://api.instabox.sh`.

The machine is `lucky-tiger-0935`. The current InstaBox API accepts its unique machine name in the `{id}` path parameter for `GET /v1/machines/{id}`. The backend requires the returned name to match exactly and validates the provider ID as `m_` followed by 26 lowercase base32 characters. The machine detail response supplies its state, runtime, resource specification, and persistent `/data` storage metadata.

## Credential scopes

| GitHub Actions secret | Required InstaBox scope | Use |
|---|---|---|
| `INSTABOX_READONLY_API_KEY` | `machines:read` | Optional dedicated read-only machine details key. |
| `INSTABOX_API_KEY` | `machines:write` | Existing machine access key used for the fixed, reviewed, non-mutating diagnostic command; it can also perform the metadata GET when no separate read-only key is configured. |

`machines:write` is powerful: InstaBox documents that it permits exec and file operations capable of changing machine data. Keep it only in the protected backend repository Actions secrets, never expose it to forked pull requests, and never print it. Do not use a workspace-admin key. No delete scope is needed. If only the existing `INSTABOX_API_KEY` is configured, the inspection reuses it for the GET request and fixed diagnostic exec; it never prints the key.

## Provider requests

### Read machine details

`GET /v1/machines/{machine_name}` (called with `lucky-tiger-0935`)

- Header: `X-API-Key` carrying `INSTABOX_READONLY_API_KEY` when configured, otherwise the existing `INSTABOX_API_KEY`.
- Require the exact machine name and documented machine ID format.
- Read `state`, `desiredState`, `spec`, `storage`, `autoSuspendAfterSeconds`, `maxRunMinutes`, and runtime readiness.
- Continue to remote inspection only when `state=running`. Never wake, resume, start, stop, pause, resize, restore or delete the machine during inspection.

### Fixed read-only diagnostic

`POST /v1/machines/{machine_id}/exec`

- Header: `Authorization: Bearer` carrying `INSTABOX_API_KEY`.
- JSON body uses exactly one `argv` array (no arbitrary user input) and a 90-second timeout.
- The reviewed command inspects `/data` capacity and top-level directory usage, process names without command-line arguments, the port 3000 listener, Docker state and published ports, and the optional worker's container metadata and local health endpoints.
- It does not read environment variables, secrets, database contents, arbitrary file contents, or account records. It does not change machine state, run Compose, pull images, deploy, prune, delete data, or modify DNS.
- On timeout or transport interruption, treat the remote outcome as unknown. Do not retry any mutating command blindly.

## Application API between Main and worker

This is distinct from the provider machine API:

- Expected origin: `https://ingest.blueski.top`, protected by Cloudflare Access. No DNS or public port change is included in this inspection.
- Main calls `GET /readyz`, `POST /v1/jobs`, and `DELETE /v1/jobs/{job_id}` after D1 durably accepts metadata.
- Job creation and acknowledgment require Cloudflare Access plus HMAC-SHA256; readiness requires Cloudflare Access.
- The worker fetches only the fixed public Blogger Atom feed, returns at most 20 metadata candidates, retains manifests for at most four hours, and downloads zero video bytes. Its `/data` spool is temporary scratch storage only: Blogger keeps all posts and media permanently, and Main/D1 owns durable accepted metadata. When the bounded spool reaches its byte or file ceiling, the worker evicts the oldest unexpired manifest first (FIFO), oldest to newest, to admit new work; evicted candidates can be rediscovered from Blogger.
- Main revalidates member/blog ownership, exact post identity, visibility and Blogger-native video markup before D1 promotion. D1 remains durable; VPS spool is disposable scratch.

See [VPS Video Ingest Contract v1](VPS_VIDEO_INGEST_CONTRACT_V1.md) and [the OpenAPI contract](../contracts/internal/openapi/vps-video-ingest-v1.yaml).

## Deployment boundary

- Build an immutable GHCR image and deploy by digest only after read-only inspection succeeds.
- Bind the worker only to `127.0.0.1:8788` initially. Do not publish port 8788 or alter the existing public port 3000.
- Do not revive the legacy API/PostgreSQL/MinIO stack, run migrations, or use the VPS as a general backend or permanent media origin.
- If the machine pauses or is unavailable, Main continues using D1 and Blogger-native playback; discovery pauses gracefully. VPS cleanup is strictly limited to the dedicated worker spool; never prune unrelated Docker volumes, wipe `/data`, or remove existing user data.
- A provider API response, successful exec, or running container alone does not prove end-to-end ingestion acceptance.