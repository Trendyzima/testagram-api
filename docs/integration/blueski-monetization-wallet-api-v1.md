# Blueski Monetization and Profile Wallet API Contracts — V1

**Status:** proposed contract. These endpoints must not be consumed until implemented by Main and covered by compatibility tests. Main (Trendyzima/blogger-and-GitHub-) remains the sole production API/runtime and D1/ledger authority. This repository owns schemas and compatibility only.

## Identity and privacy

All creator and wallet operations require a Main-issued authenticated session. Resolve the creator from the session; never accept a client-supplied creator ID as authority. Public profiles expose only explicitly public monetization metadata. Wallet balances, transactions, payout destinations, tax/KYC details and private analytics are owner-only. Cross-user object access returns non-enumerating not-found.

## Proposed route families

| Method | Route | Purpose |
|---|---|---|
| GET | /api/creator/monetization/catalogue | List authenticated creator's owned article/video eligibility |
| PATCH | /api/creator/monetization/settings | Set creator-wide monetization preference |
| PATCH | /api/creator/monetization/content/{content_key} | Pause/resume one owned item |
| GET | /api/creator/earnings/summary | Pending, reserved, available, lifetime paid and as-of |
| GET | /api/creator/earnings/content/{content_key} | Owner-only item earnings breakdown |
| GET | /api/creator/earnings/transactions | Paginated source/ledger statement |
| GET | /api/me/wallet | Authenticated wallet projection |
| GET | /api/me/wallet/transactions | Owner-only wallet history |
| GET | /api/me/wallet/payout-destinations | Masked payout destinations and verification states |
| POST | /api/me/wallet/payout-destinations | Add/verify destination with step-up auth |
| POST | /api/me/wallet/payout-requests | Idempotent withdrawal request |
| GET | /api/me/wallet/payout-requests/{request_id} | Owner-scoped payout status |
| GET | /api/ads/placements/{placement} | Eligible sponsored inventory for authorized visible context |
| POST | /api/ads/events | Submit signed, deduplicated delivery/view/click/conversion evidence |
| GET | /api/advertiser/campaigns | Advertiser-owned campaigns |
| POST | /api/advertiser/campaigns | Create draft campaign |
| PATCH | /api/advertiser/campaigns/{campaign_id} | Pause/update advertiser-owned campaign |
| GET | /api/advertiser/campaigns/{campaign_id}/report | Privacy-safe reconciled report |

These paths are proposals, not claims of current route existence. Main must audit existing routes and avoid collisions or duplicate semantics.

## Canonical event types

- monetization.content.eligibility.changed
- monetization.content.preference.changed
- ads.campaign.reviewed
- ads.delivery.recorded
- ads.event.invalidated
- creator.earning.posted
- creator.earning.reversed
- wallet.payout.requested
- wallet.payout.state_changed
- wallet.payout.reconciled

Use the existing platform-service webhook envelope, strict versioned schemas, unique event IDs, producer timestamps, canonical subject references, privacy-minimized metadata, signing, replay protection, durable outbox, retries and consumer acknowledgments. Never put payment secrets, full phone numbers, KYC data, raw viewer identifiers or wallet balances in shared event payloads.

## Money schema invariants

- amount_minor is a non-negative integer; currency is an ISO 4217 code.
- Creator share schedules are versioned; each earning records schedule ID/version and calculation basis.
- Event IDs and idempotency keys are unique in documented scope and bound to request hashes.
- A posted journal has balanced debit/credit lines and immutable references.
- A payout is not paid until provider reconciliation evidence is recorded.
- Pending, reserved, available, lifetime-earned and actually withdrawn amounts are separate projections.
- Reversals create linked compensating entries; posted entries are never edited/deleted.

## Response semantics

Use explicit states and server timestamps. Distinguish estimated, pending, reserved, available, submitted, paid, failed, returned, held and reversed. Return 409 IDEMPOTENCY_CONFLICT if a key is reused with a different payload. Return non-enumerating 404 for foreign wallet, payout, transaction or content IDs. Return stable policy reasons without leaking private moderation evidence. Use opaque cursors and stable pagination. Mutations require authorization, CSRF where cookie-authenticated, rate limits and audit semantics.

## Contract acceptance

1. Audit Main's current routes, schemas and tests before freezing paths.
2. Define strict OpenAPI request/response and JSON event schemas.
3. Add positive, negative, cross-user authorization, replay, duplicate, currency and integer-overflow fixtures.
4. Generate/verify SDKs; Flutter consumes only released Main routes.
5. Keep payout APIs disabled or explicitly unavailable until provider/compliance gates pass.
6. Verify public profiles, feeds and federation never leak private wallet, payout, KYC or viewer data.

## Implemented in Main runtime slice (PR #949)

The following routes are implemented in the Main candidate branch, subject to its additive D1 migration and CI/review:
- `GET /api/creator/monetization/catalogue` — authenticated owner catalogue reconciliation for Blogger public articles/videos, native published articles and public embeddable YouTube videos. Items are pending policy/rights review by default.
- `PATCH /api/creator/monetization/settings` — accept the current creator terms and pause/resume creator-wide preference.
- `PATCH /api/creator/monetization/content/{content_key}` — owner-scoped item opt-out/preference.
- `GET /api/me/wallet` — authenticated profile-linked KES creator ledger projection; pending, reserved, available and lifetime-paid are distinct.

The current catalogue does **not** serve ads or post advertising revenue. The wallet currently reports existing supporter-payment ledger state only; confirmed earnings are not represented as withdrawals. Lifetime withdrawn remains zero until verified payout settlement is implemented. Payouts are explicitly unavailable. These routes must not be described as a live ad-revenue or cash-out product until subsequent delivery slices complete.

- `PATCH /api/creator/monetization/content/{content_key}` also supports an explicit `rightsAttested` declaration. Changing the declaration resets the item to pending review and clears prior moderator review evidence.
- `POST /api/moderation/creator-monetization/{content_key}/review` is moderator-only. It records a policy decision and reason code; an `eligible` decision requires creator rights attestation. This review is not an ad-delivery switch.

The catalogue uses stable keyset pagination (`limit` 1–200 and opaque-to-client `cursor`) so large creator libraries are not capped at a fixed first-page count. Source reconciliation happens before each page is returned.

## Main runtime response shape

- Catalogue pages return `items`, `counts`, `nextCursor` and `hasMore`. Each item includes `content_key`, `source_type`, `content_type`, `source_id`, `content_title`, `eligibility_state`, `creator_enabled`, `rights_attested_at`, `rights_verified_at`, `policy_reviewed_at` and a public-safe `eligibility_reason`. Page size is bounded to 200 and uses stable content-key keyset pagination.
- Wallet responses return `currency: KES`, `availableMinor`, `reservedMinor`, `pendingMinor`, `lifetimeEarnedMinor`, `lifetimePaidMinor`, `asOf`, `payoutsEnabled` and `payoutStatus`. All amounts are integer minor units. `lifetimePaidMinor` remains zero until a verified payout provider confirms settlement; confirmed supporter earnings are not misrepresented as withdrawals.
- The catalogue excludes private creator profiles, disconnected/unprivileged Blogger blogs, deleted/non-public content and unknown/made-for-kids YouTube videos. Any source update invalidates prior rights and policy review evidence.
