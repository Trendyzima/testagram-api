# Authentication and authorization

## Authority

`Trendyzima/blogger-and-GitHub-` is the sole production identity, session and authorization authority. It runs on Cloudflare Workers and D1. This repository defines OpenAPI and SDK contracts only; it is not an authentication server or alternate runtime.

The canonical Testagram member key is the stable Main-owned `users.id`. Google is an identity-verification provider, not the owner of Testagram profiles, posts, followers, media or federation actors. Email is private account/recovery metadata and must never become a public handle, actor ID or media-owner key.

## Account creation and sign-in

Main uses Google OpenID Connect for the current public web and native account journeys.

- Web: `GET /auth/google/start` begins Google sign-in in the browser. Main verifies the returned ID token's signature, issuer, audience, expiry, Google subject and verified email.
- Native: `GET /auth/google/mobile/start` begins the system-browser flow. Flutter supplies S256 PKCE state/challenge and receives only a short-lived, one-time Testagram authorization code at `testagram://oauth/callback`. Google provider tokens never enter Flutter.
- A first verified Google identity is provisioned as a Testagram member by Main. Main derives a stable user ID from the immutable Google subject, rejects verified-email collisions with a different existing Testagram identity, and idempotently provisions the private email identity, media identity and member profile.
- A returning Google subject resolves to the existing Testagram member. Do not create a second member by changing display name, email case, Blogger account or username.
- First-time web members return to Testagram with a welcome marker. Blogger authorization is a separate optional publishing connection and must never be a prerequisite for creating or using a basic Testagram account.
- Ordinary account access does not require government ID, selfie, identity evidence, manual review or identity approval. Any optional identity-assurance process is separate and may protect only specifically designated sensitive capabilities.

Google account recovery is the current sign-in recovery path. Main does not currently expose a public email/password signup, password-reset or password-change endpoint. Do not advertise those endpoints or route the default Flutter Main client to a separate native-password identity service unless Main implements and contract-tests that capability.

## Sessions and sign-out

### Web

Main sets a signed `flixnet_session` cookie with `HttpOnly`, `Secure`, and `SameSite=Lax` attributes. D1 stores a hash of the opaque session identifier and its expiry; the raw session identifier is not stored as the session lookup key. `POST /auth/logout` revokes the current web session and clears the cookie. Authenticated requests resolve the session through Main's `current()` authorization helper.

### Native

- Mobile authorization codes are hashed, short-lived (90 seconds), PKCE-bound and single-use.
- Access tokens are opaque, short-lived (15 minutes), and stored only as SHA-256 hashes in D1.
- Refresh tokens are opaque, one-time rotating credentials stored only as hashes in D1. Flutter persists only the refresh credential in platform secure storage; access tokens remain in memory.
- Refresh-token replay revokes the affected mobile session.
- `POST /api/mobile/auth/logout` revokes the current device session. `GET /api/mobile/auth/session` resolves the authenticated member.

Current limitation: Main exposes current-session sign-out, but the public contract does not yet provide a cross-device session inventory or logout-all operation. Do not claim that signing out one device revokes every other device.

## Separate integrations and identity boundaries

- Blogger is an optional, independently authorized publishing destination. It is not Testagram sign-in and must not be required for account creation.
- Flutter consumes Main's public API and must not keep a second member identity store.
- Federation consumes Main's stable user/actor mapping. It must not create, merge or reassign Testagram users; email remains private.
- Actions Rank evaluates ranking quality only and receives no member IDs, credentials, private reading history or session data.
- CDN compatibility tooling is not an account, identity or session authority. It must never authenticate Testagram members or decide media ownership.

## Additional account-management capabilities

The current Main route inventory does not yet expose a public session-management page, logout-all endpoint, member account deletion workflow or member data-export endpoint. These are product gaps to implement in Main before clients advertise them. Account deletion must coordinate owned posts, Blogger publishing history, media references, federation tombstones, notifications and legal retention; it must not be implemented as a blind row delete.

## Security rules

- Never ship Google client secrets, OAuth refresh tokens, Main session secrets, mobile refresh tokens, internal service credentials or storage credentials to a client.
- Never accept a Google access token as a Testagram API bearer token.
- Never merge accounts on email equality alone; the immutable verified Google subject is the external identity key and Main's user ID is the permanent Testagram principal.
- Never treat client-side role claims or hidden UI controls as authorization.
- Every read/write must be scoped to the Main-authenticated member and current visibility, ownership, blocks, mutes and moderation policy.
- Do not log authorization codes, cookies, bearer tokens, refresh tokens, recovery links or private email attributes.
- Use TLS for all non-local traffic.
