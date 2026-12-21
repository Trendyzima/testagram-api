# Testagram eight-repository integration contract

This repository is the canonical contract control plane, not a deployed API gateway.

## Canonical eight
1. `Trendyzima/blogger-and-GitHub-`: sole runtime, identity, authorization, D1, product APIs, publishing, media and deployment.
2. `Trendyzima/testagram-flutter-client-`: native API consumer.
3. `Trendyzima/testagram-api`: OpenAPI, schemas, SDKs, route registry, versioning and compatibility.
4. `Trendyzima/actions-rank`: CI and offline ranking evaluation.
5. `Trendyzima/federation`: ActivityPub/WebFinger protocol primitives.
6. `Trendyzima/cdn-`: Blogger-origin compatibility fixtures.
7. `Trendyzima/the-algorithm`: algorithm research and deterministic ranking components; no independently deployed service.
8. `Trendyzima/communitynotes`: note/rating/scoring model and offline evaluation; Main owns runtime records and authorization.

## Excluded
`Trendyzima/Testagram-backend-` and `Trendyzima/Testagram-data-centre-` are explicitly outside the eight-repository product architecture. No SDK, workflow, runtime URL, deployment target or production dependency may point to them.

## API ownership rules
All public and internal product routes are implemented by Main's existing Cloudflare Worker and catalogued here. This repository must not introduce a gateway, API server, database, identity provider or media origin. Every client-consumable operation requires request/response schemas, auth and visibility semantics, error contract, ownership rules, and producer/consumer tests.

Ranking and notes are bounded Main-owned APIs/data contracts. Ranking cannot authorize or retrieve data. Notes cannot alter original content. Federated operations remain Main-authorized and privacy-filtered. Media references preserve member ownership and Blogger canonical IDs.

Cross-repository dependencies must be pinned to immutable commit SHAs in CI. Branch names and floating tags are not release pins. Breaking changes require coordinated producer/consumer updates and compatibility tests.
