# Testagram ten-node integration contract

This repository is the canonical API and event-contract control plane, not a deployed API gateway.

## Canonical architecture: nine core repositories plus one supporting integration repository

The product has nine core repositories and one supporting Data Centre repository. The integration mesh therefore has exactly ten registered nodes. The Data Centre participates in source inventory, migration, retention, deletion, recovery, privacy and resource-boundary conformance; it is not a tenth product runtime or independent data plane.

| Node | Repository | Authority and boundary |
|---|---|---|
| Main | `Trendyzima/blogger-and-GitHub-` | Sole production webapp/runtime, Cloudflare Worker/Pages/D1, identity, authorization, APIs, publishing, feeds, moderation and deployment |
| Flutter | `Trendyzima/testagram-flutter-client-` | Android/native client; consumes reviewed Main APIs |
| API | `Trendyzima/testagram-api` | OpenAPI, JSON schemas, SDKs, route/event registry, versioning and compatibility contracts; no runtime |
| Actions Rank | `Trendyzima/actions-rank` | GitHub Actions orchestration, cross-repository CI and offline deterministic evaluation; no production runtime |
| Federation | `Trendyzima/federation` | ActivityPub/WebFinger protocol primitives and conformance; Main owns production endpoints and state |
| CDN compatibility | `Trendyzima/cdn-` | Blogger-origin range/cache/playback compatibility fixtures; no permanent media origin or proxy |
| Algorithm | `Trendyzima/the-algorithm` | Ranking research and deterministic offline evaluation; no standalone production service |
| Community Notes | `Trendyzima/communitynotes` | Notes/scoring research and offline evaluation; Main owns product records, permissions and moderation |
| Video staging | `Trendyzima/Testagram-backend-` | Optional bounded Blogger video-feed metadata ingestion/staging only; no general backend |
| Data Centre | `Trendyzima/Testagram-data-centre-` | Supporting lifecycle/migration/retention/deletion/recovery/privacy/resource-boundary conformance; no production runtime |

The nine-core product source lock intentionally excludes Data Centre from production runtime dependencies. The ten-node fusion registry includes all ten repositories for CI verification and acknowledgment. These are different scopes, not conflicting inventories.

## API ownership rules

All public and internal product routes are implemented by Main's existing Cloudflare Worker and catalogued here. This repository must not introduce a gateway, API server, database, identity provider or media origin. Every client-consumable operation requires request/response schemas, auth and visibility semantics, error contract, ownership rules, and producer/consumer tests.

Ranking and notes are bounded Main-owned APIs/data contracts. Ranking cannot authorize or retrieve data. Notes cannot alter original content. Federated operations remain Main-authorized and privacy-filtered. Media references preserve member ownership and Blogger canonical IDs.

## Cross-repository dependency policy

Cross-repository dependencies must be pinned to immutable full commit SHAs. A pin identifies the exact contract snapshot intentionally consumed; a newer API main commit must not be substituted merely because it exists. Pin advancement requires a source diff, compatibility tests, consumer workflow updates and a green ten-node mesh run. Branch names and floating tags are not release pins. Breaking changes require coordinated producer/consumer updates and compatibility tests.

The nine-core source lock and the ten-node fusion registry must remain separately named and tested. Do not reclassify the supporting Data Centre node as a production runtime or omit it from ten-node CI.
