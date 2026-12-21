# Testagram central API governance

## The API repository is the centre of all API contracts

`Trendyzima/testagram-api` is the single control plane for the eight-repository platform's API surface. Every public endpoint, internal service interface, protocol bridge, event schema, SDK surface, version, deprecation and compatibility rule is catalogued and reviewed here.

This does **not** create a second production API server. The only production API runtime is the Cloudflare Worker in `Trendyzima/blogger-and-GitHub-`, served at `https://api.blueski.top`. Main owns execution, member identity, authorization, D1 data, Blogger OAuth and synchronization, social operations, federation routes and delivery. The API repository owns the contracts those routes must implement.

## Eight-repository API ownership

| Repository | API responsibility |
|---|---|
| `blogger-and-GitHub-` | Implements and operates the production Main Worker APIs. |
| `testagram-api` | Central OpenAPI, internal contracts, schemas, route registry, SDKs, versioning and compatibility gates. |
| `testagram-flutter-client-` | Consumes reviewed Main API operations through the shared Dart client and native adapters. |
| `actions-rank` | Validates API/feed integration against immutable source pins; never serves product endpoints. |
| `federation` | Supplies ActivityPub/WebFinger protocol primitives; Main owns all production federation endpoints and state. |
| `cdn-` | Supplies Blogger-origin media compatibility fixtures; it is not a media API or origin. |
| `the-algorithm` | Supplies ranking research and deterministic offline components; no standalone runtime. |
| `communitynotes` | Supplies note/rating/scoring research and offline evaluation; Main owns records and authorization. |

The machine-readable source of truth is `contracts/registry/api-governance.json`. The eight-repository ownership map remains in `contracts/registry/eight-repository-architecture.json`.

## API flow

1. Web and Android send product requests to the same Main Worker origin.
2. Main authenticates the member and enforces account, blog ownership, visibility and authorization rules.
3. Main calls Google/Blogger or its pinned protocol libraries only where the operation requires them.
4. Main persists canonical application state in its D1 database and returns the documented response.
5. API contracts and schemas in this repository define the request, response, errors and compatibility guarantees.
6. Actions Rank and the repository CI validate producer/consumer compatibility using immutable commit SHAs.

No client should call Blogger APIs directly with provider credentials. No companion repository may create a competing public API, identity authority, database or media origin.

## Route maturity

The route inventory is source-audited against the pinned Main Worker commit. An implemented handler is not automatically a stable client API. Every route has one of four states:

- `registered-only`: handler exists, but request/response, auth or privacy semantics are not fully reviewed. Do not add it to SDKs or clients.
- `contracted`: reviewed in OpenAPI and safe for clients to adopt under its documented constraints.
- `deprecated`: remains temporarily available with a migration path and sunset policy.
- `retired`: removed from the active API surface; never reintroduce it as a parallel service.

Promotion to `contracted` requires source verification, request/response schemas, authentication and authorization rules, visibility/ownership semantics, error behavior, and producer/consumer tests. The audit fails if an OpenAPI operation is absent from the source inventory, if a route is marked contracted but missing from OpenAPI, or if an SDK advertises an uncontracted legacy path.

## Change and release sequence

1. Change the owning producer in Main or the relevant protocol/compatibility library.
2. Update this repository's OpenAPI/schema/route inventory and compatibility tests in the same integration change.
3. Regenerate or update shared SDKs and pin the exact API contract commit in consumers.
4. Run API contract CI, the owning repository's CI, and cross-repository tests against immutable SHAs.
5. Merge the producer and contracts only when both sides agree.
6. Deploy only through Main's reviewed Cloudflare release workflow; verify live health and real provider behavior separately.

A green schema build is not proof of live OAuth, Blogger synchronization, federation delivery or media playback. Those require provider-backed acceptance against the deployed Main Worker.

## Local validation

```sh
npm ci
npm run check
```

For Dart SDK validation:

```sh
cd packages/dart
dart pub get
dart format --set-exit-if-changed .
dart analyze
dart test
```


## Explicitly excluded repositories

`Trendyzima/Testagram-backend-` and `Trendyzima/Testagram-data-centre-` are outside the eight-repository product architecture. They must not appear in source locks, client SDKs, API routes, CI checkout dependencies or production deployment configuration.
