# Six-repository service ownership and request flow

This document defines the owner-approved six-repository architecture. The API repository is a build-time contract/SDK control plane only; it is not in the runtime request path.

## One product runtime

`Trendyzima/blogger-and-GitHub-` is the sole Testagram production runtime. It owns testagram.site and www.testagram.site, the Cloudflare Worker, D1, member identity, authentication, authorization, posts, social records, media lifecycle, feeds, moderation and production deployment.

The request path is:

```text
Flutter / Web client
        |
        | public authenticated or explicitly public Main API
        v
Main Cloudflare Worker (sole API and authorization authority)
        |                  |                    |
        |                  |                    +--> Federation protocol package
        |                  |                         (ActivityPub primitives only)
        |                  |
        |                  +--> Blogger (member-owned canonical media and posts)
        |
        +--> D1 (social state and media metadata/references only)

API contracts ------ build-time schemas/OpenAPI/SDKs
Actions Rank ------- immutable pins and cross-repository CI
CDN repository ----- Blogger-origin compatibility fixtures only
```

## Six repository ownership

| Repository | Owns | Must not own |
|---|---|---|
| `blogger-and-GitHub-` | Sole product runtime, identity, authorization, Worker/D1, publishing, feeds, media lifecycle and deployment | No second product backend or permanent media byte store |
| `testagram-flutter-client-` | Native UI, navigation, device permissions, local file selection and playback | Identity authority, Blogger credentials, D1, CDN private origin or independent upload service |
| `testagram-api` | Public OpenAPI, versioned schemas, SDKs, compatibility rules and source registry | Runtime gateway, product data or authorization |
| `actions-rank` | CI orchestration, immutable source pins and cross-repository regression assertions | Product runtime or separate ranking API |
| `federation` | ActivityPub serialization, parsing, signing, validation and conformance tests | Production identity, persistence, inbox/outbox routes or media bytes |
| `cdn-` | Blogger URL, range, seek, cache-header and no-proxy compatibility fixtures | Deployed CDN, origin, object storage, HLS/DASH proxy or private-media relay |

## Canonical Blogger media lifecycle

- Each member publishes through their own connected, writable Blogger blog.
- Main validates the authenticated identity, connected blog role, file metadata, idempotency and visibility.
- Images use Gmail API Mail2Blogger and exact draft reconciliation; a Gmail receipt is not a verified asset.
- Videos use a metadata-only Blogger draft; the member uploads the binary through Blogger's native editor; Main synchronizes and verifies the exact post/player reference.
- D1 stores owner/blog/post IDs, MIME, dimensions, fingerprints, lifecycle and verified URLs only.
- Direct Blogger CDN video URLs are native-playable only after MIME/signature and byte-range verification. Tokenized `video.g?token=...` URLs remain exact Blogger native-player URLs.
- The public native video feed is Blogger-only. Testagram-authored YouTube uploads are retired; optional external references are not a storage or playback fallback.
- Blogger media is public-origin. Private messages, encrypted conversations, private communities and followers-only media fail closed.

## Release and compatibility rules

- Flutter consumes Main's public API and released schemas; no client-side provider credentials.
- API documents only source-audited Main routes and keeps private service details out of public SDKs.
- Actions Rank validates immutable commit sets; a green contract test is not a live provider/device acceptance.
- Federation exports eligible public verified Blogger references only and never fetches, copies, transforms, caches permanently or re-hosts binaries.
- CDN compatibility tests prove direct Blogger delivery, Range/206, seek behavior, exact token preservation and no-store behavior. No CDN service is required in the product request path.
- Production DNS, OAuth, D1 and deployment changes remain Main-owned and require separate review.
