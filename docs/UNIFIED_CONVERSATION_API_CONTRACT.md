# Unified Conversation API Contract

Status: proposed contract guidance. Reconcile every operation with the current OpenAPI document before adding routes. This file is not evidence that these operations are already implemented.

## Contract principles

- Keep post comments/replies, community discussions and question answers as distinct domain aggregates.
- Provide shared response models for clients, but preserve domain-specific authorization and lifecycle.
- Use opaque keyset cursors bound to parent/root, ordering direction and last (created_at, id) tuple. Reject malformed or cross-parent cursors.
- All create operations accept an optional idempotency/client-request key scoped to actor + operation + parent. Replays return the original result.
- Enforce page size (default 30, max 50) and recursive depth (proposed max 8) server-side. Never rely on client indentation limits.
- Return structured errors: `AUTH_REQUIRED`, `NOT_FOUND`, `POLICY_DENIED`, `BLOCKED`, `RATE_LIMITED`, `INVALID_PARENT`, `DEPTH_LIMIT`, `CURSOR_INVALID`, `IDEMPOTENCY_CONFLICT`.
- Do not leak private object existence, private community membership, blocked actor content or moderation-only metadata.
- Include capability and policy summaries in read models, not internal moderation notes.

## Shared conversation item

Required fields: `id`, `kind`, `rootId`, `parentId`, `author`, `createdAt`, `updatedAt`, `audience`, `visibility`, `moderationState`, `replyPolicy`, `directReplyCount`, `reactionSummary`, `source`, `capabilities`.

Optional fields: `body`, `media`, `quoteOf`, `repostOf`, `totalDescendantCount`, `cursor`, `accepted`, `featured`, `citations`, `revisionSummary`.

## Reply pagination

The current recursive social reply query is ascending by `created_at, id`. Contract semantics must explicitly say `after` for forward traversal or `before` for reverse traversal. Do not use a `beforeCreatedAt` name for a query that applies a greater-than comparison. Cursor payload must be integrity-protected and bound to the root and immediate parent.

## Reply create

Validate, in order: authentication; rate limit; root and parent visibility; parent belongs to requested root; audience and reply policy; block/mute rules; community membership; content safety; media ownership/limits; depth; idempotency. Persist reply + attachment references atomically where the storage supports it. Queue federation and notifications through idempotent outbox events after durable persistence.

## Quote and repost

A repost is an actor/object edge and can be undone. A quote is a new authored object referencing the original object; it has its own body, visibility and lifecycle. Reads must independently re-check visibility of the referenced object and must not reveal content after deletion or restriction.

## Knowledge answers

Questions, answers, votes, accepted-answer state, revisions and citations remain in their existing domain. Citation submission is not citation verification. Include verification provenance and timestamps only when a verifier has actually checked the source. Preserve answer edit history and permission to accept/feature.

## Compatibility and rollout

Additive fields first; old clients must safely ignore unknown fields. Add endpoints only when no equivalent existing route exists. Use contract fixtures for web, Flutter, federation and migration tests. Roll out behind capability flags only where an incomplete client would otherwise expose unsafe or confusing behavior.
