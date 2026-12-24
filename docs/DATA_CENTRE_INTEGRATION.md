# Data Centre integration contract (tenth supporting repository)

## Integration status

`Trendyzima/Testagram-data-centre-` is the tenth repository in the Testagram integration programme, alongside the nine core repositories. It is a supporting source and conformance participant—not a second production data centre.

The nine-core product/runtime architecture remains unchanged. Main (`blogger-and-GitHub-`) remains the only production application, API, identity/session authority, Cloudflare Worker/D1 owner and deployment authority.

## Integration paths

| Core repository | What Data Centre contributes | What must not be introduced |
|---|---|---|
| Main | Reviewed source inventory, media lifecycle/cleanup ideas, bounded ingestion policy evidence | Separate API, DB, storage origin, video transcoder, notification service or runtime |
| Flutter | Contract fixtures and client-facing compatibility requirements only through Main/API | Direct calls to Data Centre, provider/node credentials or infrastructure APIs |
| API contracts | Versioned schemas for approved metadata-only ingestion and lifecycle contracts | Planned-but-unimplemented Data Centre routes treated as live |
| Actions Rank | Immutable source pin, boundary checks, CI receiver and reconciliation evidence | Production secrets, user data, cross-repository write credentials or runtime orchestration |
| Federation | Protocol boundary documentation and conformance evidence | Data Centre-hosted actors, inbox/outbox workers or identity state |
| CDN compatibility | Blogger-origin range/cache/playback fixtures | R2/B2/MinIO media origin or a second media proxy |
| Algorithm | Infrastructure-independent evaluation fixtures | Standalone ranking service or private infrastructure data |
| Community Notes | Offline reliability/provenance evaluation fixtures | Data Centre-owned notes, ratings or contributor identities |
| Backend/video staging | Forensic source comparison and candidate metadata policy | General Go/PostgreSQL backend or persistent video storage |

## Source audit disposition

The current Data Centre mainline contains historical infrastructure implementations that are not safe to deploy into the approved architecture without redesign:

- `cloudflare/media-worker` is explicitly marked legacy and not a production delivery path.
- `realtime/` assumes Backend/Neon identity and durable message storage; it is not a direct dependency of Main's Worker/D1 runtime.
- `backend/services/video-worker` performs FFmpeg processing and writes Testagram-owned media storage; this exceeds the approved metadata-only temporary VPS role.
- `node-agent/`, Compose stacks, provider storage APIs and the historical platform/media services are not approved production runtimes.
- Historical API documents describe private storage/media/notification services, but their own contract says several cache/rate-limit/queue and media placement routes are not implemented. Planned routes must not be consumed as live APIs.
- Historical migrations include overlapping numbering and provider-specific storage models; they must not be copied into Main's D1 migrations.

These sources remain preserved for review. No historical DB, object bucket, media bytes, identity evidence, OAuth grant, or VPS volume is migrated by this contract.

## Approved extraction sequence

1. Pin Data Centre by immutable commit SHA.
2. Run source and boundary conformance checks in Actions Rank.
3. Extract only a narrowly scoped, independently tested component whose behavior is compatible with Main's existing APIs and Blogger ownership.
4. Publish any shared contract in this repository before implementing it in Main.
5. Implement runtime behavior in Main; clients consume Main's versioned APIs.
6. Verify the four-hour maximum scratch TTL, quotas, cleanup on success/failure/restart, idempotent candidate submission, Main-side ownership revalidation, and offline fallback.
7. Keep the VPS optional and metadata-only. Blogger remains the durable public media origin; Cloudflare/D1 remains the durable platform authority.

## Mesh semantics

The Data Centre node participates in the ten-node GitHub Actions CI control-plane mesh. Its events and acknowledgements are metadata-only. This mesh is not a production event bus and cannot deploy production, write D1, access secrets, or authorize data movement.

The previous nine-of-nine controlled receipt is historical evidence for the previous topology. The expanded mesh is not complete until a new event is accepted by all ten nodes, including Data Centre.
