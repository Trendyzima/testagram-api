# AT Protocol contract boundary

The schemas in this directory define typed references for a future, explicitly opt-in AT Protocol adapter. They do not add public API routes and must not be used by Flutter until matching Main Worker routes, authorization, persistence, rate limits, privacy controls and production acceptance exist.

## Current schemas

- atproto-identity-v1: external DID and DNS handle reference. It is not a Testagram account identity or proof of control.
- atproto-label-v1: versioned label envelope. It is not proof of a valid signature or trusted labeler. Consumers must apply expiry and negation ordering and the user's labeler policy.
- atproto-feed-generator-v1: normalized feed-generator discovery view. The service endpoint is resolved from the feed generator DID document, not read as an arbitrary field from the feed-generator record.
- atproto-moderation-preferences-v1: bounded labeler, mute and block references. These preferences do not replace Testagram's own moderation and safety enforcement.

## Compatibility and security

Main remains the only production identity, authorization and data authority. AT Protocol DIDs, handles and at:// URIs remain distinct from Testagram member IDs, ActivityPub actor URLs and Blogger blog/post IDs. Never pass Testagram session cookies, Google credentials or Blogger grants to an external AT service. External feed results and labels are untrusted until independently verified. Remote endpoints require HTTPS, SSRF-safe DNS/IP checks, redirect restrictions, bounded response sizes, timeouts and rate limits.

The current federation-library PR adds shape-normalization primitives only. Full DID resolution, OAuth/PKCE, repository signature/CAR verification, label signature verification, feed-generator interoperability, Main persistence/routes and Flutter UX remain separate work and are not claimed complete by these schemas.
