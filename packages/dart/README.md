# Testagram Main API Dart client

This reusable Dart transport is aligned to the authoritative Main Worker API at `https://api.blueski.top`. Main owns Google OIDC, native Testagram sessions, member identity, Blogger authorization, post publishing, synchronization, feeds and media lifecycle. This package owns transport and typed endpoint helpers only.

The client never accepts Google or Blogger provider tokens. Supply the current short-lived Testagram Main access token through `tokenProvider` and the native rotating-session callback through `refreshTokenProvider`; a 401 is retried exactly once. Public feed reads may explicitly opt out of authentication.

## Example

```dart
final api = TestagramApiClient(
  baseUri: Uri.parse('https://api.blueski.top'),
  tokenProvider: () => nativeAuthClient.accessToken(),
  refreshTokenProvider: () => nativeAuthClient.refreshAccessToken(),
);

final account = await api.getMe();
final blogs = await api.refreshConnectedBloggerBlogs();
final readiness = await api.getBloggerSyncStatus();
final feed = await api.getPublicPosts(maxResults: 50);
```

Publishing always targets the authenticated member's own connected Blogger blog and requires an idempotency key. The Main Worker verifies blog ownership and provider synchronization before reporting success.

## Validate

```sh
dart pub get
dart format --set-exit-if-changed .
dart analyze
dart test
```
