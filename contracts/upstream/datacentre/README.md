# Archived Data Centre upstream API references

> **REFERENCE ONLY — NOT PRODUCTION API CONTRACTS.** These OpenAPI documents are preserved for forensic comparison with the historical `Trendyzima/Testagram-data-centre-` services. They must not be published as client APIs, generated into production SDKs, mounted on Main routes, or used to create a production dependency on a separate Data Centre service.

## What these documents describe

- `video-v1.openapi.yaml` describes the historical Backend-to-Data-Centre PostgreSQL-backed video service, including owner-scoped video operations and FFmpeg/HLS media cleanup.
- `media-lifecycle-v1.openapi.yaml` describes a separate private media service with its own PostgreSQL metadata, B2/R2 object placement, replication, provider credentials and deletion lifecycle.

Those capabilities belong to the historical standalone Data Centre architecture. They are not approved components of the current Testagram production topology.

## Approved architecture

- **Main** (`Trendyzima/blogger-and-GitHub-`) is the sole production application/runtime, identity/session and authorization authority, Cloudflare Worker/Pages and D1 owner, public API and durable product-state owner.
- **Blogger** remains each member's own publishing system and the durable public media origin. Testagram does not substitute a central Blogger account or copy public media to a second permanent origin.
- **Cloudflare/D1** stores durable platform state and media metadata, not video bytes.
- **Temporary VPS lane** is limited to the isolated metadata-only Blogger Atom-feed worker in `Trendyzima/Testagram-backend-`. It fetches only a fixed public Blogger feed for a Main-supplied connected blog ID, returns untrusted candidate metadata, stores only a bounded temporary manifest, has a maximum four-hour TTL, and deletes after Main's durable acknowledgment. It does not download, transcode, store, proxy or serve video bytes.
- **Data Centre** is the tenth supporting integration repository for historical source inventory and read-only CI boundary checks. It is not a runtime, database, storage provider, identity authority or public API.

The approved server-to-server contract is [VPS Blogger video-feed ingestion v1](../../../docs/VPS_VIDEO_INGEST_CONTRACT_V1.md), with its matching OpenAPI and closed JSON schemas under `contracts/internal/openapi/` and `contracts/schemas/`. That contract is intentionally distinct from the two archived upstream specifications in this directory.

## Integration rule

Do not copy these upstream routes, migrations, provider settings, Docker services or media workers into Main, Flutter, API SDKs, Federation, CDN, Actions Rank, the algorithm, Community Notes or the temporary VPS worker. Preserve the historical source. If a future requirement genuinely needs one behavior, redesign it under a Main-owned, versioned contract with Blogger ownership, Cloudflare/D1 authority, privacy controls, bounded resource use and a rollback plan before implementing it.
