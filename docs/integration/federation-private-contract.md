# Federation API ownership and protocol contract

## Current production architecture

All production federation APIs are implemented by the single Testagram Main Cloudflare Worker at `https://api.blueski.top`, in `worker/federation.ts`. The Worker owns canonical member identity, federation consent, blocks, local posts, visibility, D1 persistence, HTTP ingress, outbound delivery orchestration and the API responses consumed by the web and Android clients.

`Trendyzima/federation` is a protocol library and conformance-test repository. Main imports its ActivityPub/WebFinger primitives through the pinned package dependency. It is **not** a separately deployed service, API server, database, identity authority or private network dependency.

The active machine-readable contract is [ActivityPub Main Worker OpenAPI](../../contracts/protocols/activitypub-main-worker-v1.yaml). The central API repository owns this contract; Main CI checks the candidate Worker against it.

## API boundaries

- **Client to Main:** authenticated Testagram routes for federation settings, remote actor resolution, follows, blocks, interactions, discovery, feeds, publishing and Blogger media imports.
- **Remote server to Main:** public WebFinger, NodeInfo, stable actor documents, collections and signed ActivityPub inboxes.
- **Main to protocol library:** local cryptographic signing/verification, actor/note/activity construction and protocol validation. This is an in-process library boundary, not HTTP.
- **Main persistence:** Cloudflare D1 owns canonical federation accounts, remote actors, follows, objects, activities, delivery jobs, moderation and media import jobs.
- **Media:** public imported media is copied only to the authenticated member's own connected Blogger blog after rights confirmation. Main stores metadata and ownership references, not public media bytes.

## Security and behavior

1. A remote handle is resolved through WebFinger JRD, and the returned subject and actor identity must match the requested account.
2. Remote URLs are HTTPS-only, public-host validated, bounded and fetched with manual redirect handling. Redirects are never followed automatically.
3. When a signed-in member resolves a remote account, Main may use that member's authorized-fetch identity where the remote server requires it. The Google/Blogger provider token is never sent to a remote server.
4. Actor identifiers are stable and keyed to the canonical local member identity, not a mutable username.
5. Inbox activities require valid HTTP signatures and actor/key ownership. Local federation consent is checked before and after signature verification.
6. Inbox receipts are durably deduplicated before HTTP 202 is returned. A 202 means accepted for asynchronous processing, not completed processing.
7. Only supported Follow and Undo inbound activity projections mutate the local social graph. Unsupported activity types remain rejected until their authorization and projection behavior is implemented.
8. Private, blocked, moderated, deleted and unaccepted remote content is excluded from member feeds and public actor collections.
9. Outbound delivery is asynchronous, bounded, retried and domain-throttled. A successful local publish does not wait for every remote server.
10. Federation does not create a second local identity, social graph or database.

## Retired contract snapshots

The following files describe a former standalone Federation HTTP service and are retained only as historical migration records:

- `contracts/upstream/federation/public-activitypub.openapi.yaml`
- `contracts/internal/openapi/federation-ingress-v1.yaml`
- `contracts/internal/openapi/backend-federation-provider-v1.yaml`
- `contracts/internal/federation-feed-v1.yaml`

They are not active deployment instructions, must not be used by clients, and must not be treated as additional production APIs. The active Main Worker contract above supersedes them.
