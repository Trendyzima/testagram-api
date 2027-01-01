# Testagram authentication and hybrid media release contract

> **Historical record — superseded for the current greenfield platform.** This document describes an earlier Backend/PostgreSQL identity and media architecture. It is retained for audit history only and is not an active production release contract. Main is now the sole production API, canonical identity, authorization and D1 authority; the canonical account identifier is Main's `users.id`. See [Main-owned authentication and session continuity v1](auth-session-continuity-main-v1.md) and the current [OpenAPI contract](openapi/testagram-v1.yaml). Do not use this historical document to introduce a second identity authority, PostgreSQL dependency, or legacy migration.

This is a cross-repository contract for Backend, Data Centre, CDN and Flutter. It is a release gate, not production cutover authorization.

## Canonical ownership

- PostgreSQL on the Testagram Backend owns canonical Testagram account UUIDs, credentials, session state, product records, media metadata, visibility, moderation, quotas, deletion tombstones and the canonical replica ledger.
- Testagram Backend is the sole end-user identity issuer and authorization authority. Public Flutter clients use Testagram-native sessions; no external identity-provider session is accepted on the end-user API path.
- The Admin Console now authenticates through the Testagram-native Backend session and stores it in an encrypted `testagram-staff` cookie (`HttpOnly`, `Secure`, `SameSite=Strict`). Staff authorization is checked against enabled PostgreSQL staff principals, enrolled WebAuthn credentials and role grants. The native-auth Backend implementation includes controlled enrollment, independent owner authorization, expiring single-use ceremonies, cryptographic registration/assertion verification, credential-counter/replay protection and Backend-signed five-minute `mfa_at` elevation. Production staff access remains fail-closed until the migration, exact RP ID/origin configuration, runtime readiness, controlled live enrollment, assertion, replay rejection and protected-action elevation pass on the deployed stack. Historical external-provider identifiers are retained only for explicit account reconciliation; foreign-provider bearer tokens are not accepted by native end-user or staff API paths.
- Data Centre owns VPS MinIO, R2/B2 replication workers and operational job/receipt state.
- Cloudflare R2 and Backblaze B2 are private object stores. Cloudflare DNS remains authoritative; Testagram Go CDN is the public media byte-delivery plane.
- CDN cache is disposable and never a durable replica.
- No Render runtime/deployment dependency.

## End-user authentication contract

1. Flutter submits email and password to Backend `POST /api/auth/login`.
2. Backend verifies the password against the canonical PostgreSQL identity, checks email verification, account enabled state and password-reset-required state. Basic accounts do not need an identity application or evidence record; an explicitly disabled account remains blocked.
3. Backend issues a 15-minute HS256 access token and an opaque 30-day refresh token. The refresh token is stored server-side only as a one-way hash.
4. Flutter stores only the refresh token in platform secure storage; access tokens remain in memory.
5. Refresh rotates the refresh token atomically. Reuse of a revoked token family revokes the family.
6. Logout revokes the current session. Logout-all increments the identity token version and revokes every active session.
7. Password recovery returns a generic anti-enumeration response, stores only a one-way hash of the single-use token, expires the token after 30 minutes, and sends the recovery link through Testagram's configured email transport. Successful reset changes the password, increments token version and revokes all active sessions.
8. Email verification uses an expiring single-use token and is required before a new account can sign in.

## Ordinary public registration

- Public self-service signup uses `POST /api/auth/signup` with email, username, password, accepted Terms, accepted Privacy Notice and an age self-declaration.
- Signup creates a pending Testagram-native account and queues email verification. After verification, the user signs in through `POST /api/auth/login`.
- Government ID, ID number, selfie, identity evidence, manual identity review, identity approval and identity-evidence storage are not prerequisites for ordinary account creation, email verification, login, refresh or logout.
- The separate `POST /api/identity/applications` workflow is optional and isolated for specifically protected capabilities. It is not the public signup path and its storage/readiness must never gate ordinary account access.

The Backend validates signature, issuer, audience, role, canonical subject UUID, session UUID, token version and expiry, then checks live PostgreSQL session/account state. A cryptographically valid JWT without an active database session is not authenticated.

## Registration and provisioning

- Optional identity-assurance applications begin with `POST /api/identity/applications`; this endpoint is not the public signup path and does not create a basic account.
- The Backend requires accepted age, Terms and Privacy declarations, a high-entropy idempotency key, configured policy versions and rate-limit capacity.
- Identity evidence requires private object storage, byte-size/content-type checks, SHA-256 verification, reviewer-access auditing and a retention/deletion worker.
- Two distinct matching identity reviewers and two distinct account approvers are required before native provisioning.
- Provisioning creates the canonical Testagram identity and profile transactionally, consumes the application-scoped authorization once, and records the provisioning ledger.
- Email verification must complete before a session can be issued.
- The optional identity-assurance workflow remains fail-closed until its dedicated PostgreSQL, private evidence storage, verified replication, policy and staff-approval prerequisites are configured and tested. Ordinary public signup depends on its native account, email-verification and PostgreSQL requirements. The declaration ledger is optional metadata: it records only affirmative Terms, Privacy or age declarations supplied by the person and must never block ordinary signup.

## Media upload contract

1. Client calls Backend with an authenticated Testagram-native session to create an upload intent.
2. Backend derives canonical owner UUID from the verified session; client cannot choose owner.
3. Backend validates namespace, visibility, moderation, MIME, maximum size, quota, key and expiry.
4. Client receives a short-lived scoped upload capability only; no provider master credential.
5. Completion includes declared SHA-256. Backend/Data Centre independently streams each copy and verifies SHA-256, size and content type.
6. Asset status becomes ready only after all required durable destinations are verified: VPS private MinIO, Cloudflare R2 private bucket and Backblaze B2 private bucket.
7. Partial provider failure leaves the asset replicating/degraded; retries are idempotent, leased and bounded.

## Media download and authorization contract

- Backend remains the sole authority for owner, visibility, moderation and viewer permission.
- Private media requires short-lived object/viewer/scope-bound authorization assertion; CDN relays to trusted Backend origin and never shared-caches private bytes.
- Public media is cacheable only after Backend explicitly confirms canonical visibility=public and status=ready.
- No direct B2/R2/MinIO URL fallback may bypass Backend policy.
- CDN must not claim provider failover until an origin adapter validates the same object digest and Backend authorization contract.
- Delete uses durable tombstones and provider receipts; CDN cache purge is not object deletion.

## Three-copy receipt semantics

Every provider receipt is keyed by canonical asset ID + provider ID + namespace + object key and contains expected and observed byte length, expected and observed SHA-256, observed content type, verification timestamp, provider operation/version identifier where available, replica state and last error category. Never persist credentials, signed URLs or authorization assertions in receipts.

Provider ETags are opaque transport metadata, not a portable checksum.

## Required cross-repository release evidence

- Backend: native auth route matrix, session/recovery/revocation tests, identity provisioning and evidence-retention integration tests, transactional outbox/replica ledger, private/public media authorization tests.
- Data Centre: native session verification for video and notifications, provider smoke tests for MinIO/R2/B2, leased replication/reconciliation, restore and delete drills.
- CDN: private cache bypass, public classification, origin auth and checksum-safe failover, HEAD/Range/HLS.
- Flutter: native email/password signup without a mandatory legal-declaration gate, optional declaration recording, email verification, login/restart/refresh/logout/recovery tests, plus separate tests proving no identity-evidence prompt or identity-review dependency on ordinary signup; upload checksum, retry, playback and deletion tests.
- API: schema compatibility, generated client drift, exact source commit pins and route inventory parity.
- Staff console: native login, encrypted session cookie, session validation and PostgreSQL role/MFA checks are implemented. Complete the fail-closed invitation and two-person staff-role onboarding workflow before opening staff enrollment.

No repository PR is merged merely because its local tests pass. Require exact-head CI, review, staging evidence and cross-repository compatibility. Any production provider/auth/DNS change requires a separate explicit release approval.

The legacy Fresh Backend image and its external identity-provider configuration are no longer part of the supported Data Centre deployment graph. Data Centre Compose selects the canonical Backend `cmd/api` image. The API bridge currently pins the validated Backend PR #424 candidate for integration checks; after merge, refresh the immutable source pin and route inventory to the exact merge commit. Deployed traffic, account reconciliation, rollback and production cutover still require separate verification and approval.
