# Main-owned authentication and session continuity v1

**Status:** current greenfield-platform contract. This document applies to the Main Worker and its web/Flutter consumers. It supersedes the historical Backend/PostgreSQL authentication architecture recorded in `auth-storage-production-release-gates.md`.

## Canonical identity

- Main is the only production API, identity, authorization and D1 authority.
- The canonical account identifier is Main's `users.id`. Google OIDC and email/password are independent authentication methods that resolve to this same account identity.
- Email verification proves control of an email address; it does not create a second identity authority. A unique verified email identity is linked to one canonical `users.id`.
- Blogger OAuth is a separately linked provider grant. It is not a Testagram login identity and cannot create or replace the canonical account.
- Both Blogger synchronization routes resolve the same canonical owner: direct member synchronization authenticates through the Main session; the journal/WebSub route revalidates the same actor, verified Blogger grant, connected-blog ownership and role before indexing.
- No account migration, data transfer, VPS identity authority, PostgreSQL identity dependency or change to existing Blogger ownership is authorized by this contract.

## Authentication routes

1. Google OIDC remains available for web and native sign-in. Native sign-in uses a one-time, short-lived PKCE-bound code; Google provider tokens do not enter the Flutter client.
2. Email/password signup creates a pending Main-owned account, stores a salted PBKDF2 password hash and sends an expiring, single-use email verification link/code.
3. Opening a verification link automatically submits its one-time token to Main. Verification claims the unique email identity before conditionally activating the account, so a concurrent same-email claim cannot activate the losing account.
4. Email/password login is allowed only after email verification and active account checks.
5. Email/password web sessions are persisted in Main's `sessions` table. Mobile sessions persist only token hashes in `mobile_sessions` and `mobile_refresh_tokens`; plaintext refresh credentials remain in native secure storage.
6. Google OIDC web credentials are signed, typed, expiring Main tokens carrying a session-family identifier and unique token identifier. Main checks them against the revocation ledger on every authenticated request.
7. New mobile sessions use short-lived access credentials and rotating refresh credentials. Durable refresh consumption, access replacement and successor-token insertion occur in one D1 transaction.
8. A legacy signed mobile refresh credential is upgraded to a durable mobile session in the same D1 transaction that revokes the legacy token family. If the transaction fails, neither side is committed and the old credential remains usable for retry.
9. Password reset invalidates all existing web and mobile sessions, including previously issued signed tokens.

## Revocation semantics

- Web logout persists server-side revocation/deletes the durable session before clearing the cookie and returning `204`.
- Mobile logout revokes the durable session and its refresh credentials, or revokes the signed token family in Main's ledger.
- New signed mobile sessions can be revoked by their shared family identifier. Legacy signed access tokens without a family identifier require the paired refresh token in the logout request so both old credentials can be revoked.
- A `409` response means a legacy client did not provide the paired refresh credential. The client must update and retry.
- A `503` response means server-side revocation could not be confirmed. Web and mobile clients must retain their current cookie/refresh credential and offer retry; clearing local state alone is not successful revocation.
- Revocation rows remain effective through the maximum credential expiry (with a 30-day minimum retention window) and are reclaimed in bounded best-effort batches.
- Refresh-token reuse revokes the affected mobile session family. A valid signature alone is never sufficient to authenticate a revoked session.

## Data and deployment boundaries

- The additive migration `worker/migrations/20270101_auth_session_revocations.sql` creates the revocation ledger and expiry index. It does not update, delete, migrate or rewrite existing user, Blogger grant or connected-blog records.
- The session-aware Worker deployment must preflight the migration and fail closed if the ledger is absent.
- CI and contract tests must verify email-link replay/expiry, same-email identity races, durable session creation, atomic refresh rotation, legacy-token upgrade, password-reset revocation, logout failure behavior, and both Blogger routes' canonical owner checks.
- Flutter must send the paired refresh token during logout, retain credentials on transient revocation failure, and clear local credentials only after server-confirmed success or a server-confirmed invalid session.
- A passing PR does not authorize a production migration or deployment. Apply the additive migration and deploy the Worker only through a separately approved release, followed by real staging and production verification.

## Source of truth

The OpenAPI operations in `contracts/openapi/testagram-v1.yaml` are the machine-readable API contract. This document records their security and lifecycle invariants. Main implements them; Flutter consumes them; auxiliary repositories do not issue end-user identities or independently authorize Main API requests.
