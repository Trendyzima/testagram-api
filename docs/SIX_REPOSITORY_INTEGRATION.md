# Six-repository API contract authority

This repository is a build-time contract/SDK control plane, not a runtime service.

For the owner-directed six-repository architecture, the sole public product API runtime is the Cloudflare Worker in `Trendyzima/blogger-and-GitHub-`. The prior README/registry references to `Testagram-backend-` as the mandatory public product API, PostgreSQL identity authority, or a separately deployed Go service are not part of this approved workstream and must not be used to configure Flutter or production routing.

## Contract rules

1. Audit Main Worker route handlers and tests before documenting a route. A registry entry is not proof that a route exists.
2. Publish OpenAPI for the actual Main Worker public routes; preserve exact request/response, auth, idempotency, pagination and error semantics.
3. Flutter consumes only the released public SDK generated from this contract.
4. Private Worker bindings, D1, OAuth tokens, Gmail/Blogger secrets and internal service calls never appear in public OpenAPI or generated mobile SDKs.
5. The shared media contract has one upload coordinator in Main. API defines its public request/status/verified-asset DTOs only; it does not upload, store or proxy media.
6. Blogger is the canonical binary host for public member media. D1 stores ownership and reconciliation metadata only. Native Blogger video upload/editor and Mail2Blogger image ingestion are provider-specific flows orchestrated by Main.
7. Private attachments must fail closed; never expose a public Blogger URL as private media.
8. This repository may validate CDN compatibility fixtures but does not require or expose an independent CDN runtime.

The legacy seven-repository registry is historical input, not an instruction to deploy the excluded Backend, Data Centre, Algorithm or federated-content services. The six approved repositories are Main, Flutter, API contracts, Actions Rank, Federation and CDN compatibility tooling.
