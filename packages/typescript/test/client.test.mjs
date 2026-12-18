import test from "node:test";
import assert from "node:assert/strict";
import { TestagramApiClient, TestagramApiError, endpoints } from "../src/index.ts";

const apiOrigin = "https://api.blueski.top";

test("requires a Testagram Main access token for authenticated requests", async () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    fetch: async () => new Response("{}", { status: 200 }),
  });
  await assert.rejects(
    () => client.get(endpoints.me),
    /Testagram Main access token is required/,
  );
});

test("sends only the Testagram Main access token as the bearer credential", async () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async (_url, init) => {
      assert.equal(
        new Headers(init.headers).get("authorization"),
        "Bearer main-access-token",
      );
      return new Response(JSON.stringify({ ok: true, user: { id: "member-1" } }), {
        status: 200,
      });
    },
  });
  const result = await client.get(endpoints.me);
  assert.equal(result.user.id, "member-1");
});

test("starts native Blogger authorization through Main with validated PKCE inputs", async () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async (url, init) => {
      assert.equal(String(url), apiOrigin + endpoints.mobileBloggerAuthorizationStart);
      assert.equal(init.method, "POST");
      assert.equal(new Headers(init.headers).get("authorization"), "Bearer main-access-token");
      assert.deepEqual(JSON.parse(String(init.body)), {
        state: "testagram_mobile_blogger_v1_abcdefghijklmnopqrstuvwxyz123456",
        code_verifier: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-abc",
      });
      return new Response(JSON.stringify({
        ok: true,
        authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth?state=test",
        expiresIn: 600,
      }), { status: 200 });
    },
  });
  const result = await client.startMobileBloggerAuthorization({
    state: "testagram_mobile_blogger_v1_abcdefghijklmnopqrstuvwxyz123456",
    codeVerifier: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-abc",
  });
  assert.equal(result.expiresIn, 600);
  assert.ok(result.authorizationUrl.startsWith("https://accounts.google.com/"));
  assert.throws(() => client.startMobileBloggerAuthorization({
    state: "invalid",
    codeVerifier: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-abc",
  }), /Blogger OAuth state/);
  assert.throws(() => client.startMobileBloggerAuthorization({
    state: "testagram_mobile_blogger_v1_abcdefghijklmnopqrstuvwxyz123456",
    codeVerifier: "short",
  }), /PKCE code verifier/);
});

test("preserves Main HTTP status, string error and request ID", async () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async () => new Response(JSON.stringify({
      ok: false,
      error: "Denied by Main",
    }), { status: 403, headers: { "x-request-id": "ta-main-1" } }),
  });
  await assert.rejects(
    () => client.get(endpoints.me),
    (error) => error instanceof TestagramApiError &&
      error.status === 403 &&
      error.message === "Denied by Main" &&
      error.requestId === "ta-main-1",
  );
});

test("rejects protocol-relative paths", async () => {
  const client = new TestagramApiClient({ baseUrl: apiOrigin });
  await assert.rejects(
    () => client.get("//evil.example/path"),
    /absolute path/,
  );
});

test("publishes through the member-owned Blogger route with idempotency", async () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async (url, init) => {
      assert.equal(String(url), apiOrigin + endpoints.publishBloggerPost);
      assert.equal(new Headers(init.headers).get("idempotency-key"), "blogger-post-key-0001");
      assert.deepEqual(JSON.parse(String(init.body)), {
        blogId: "owned-blog-1",
        title: "Hello Testagram",
        content: "<p>Hello</p>",
        labels: ["news"],
        draft: false,
      });
      return new Response(JSON.stringify({ ok: true, data: { id: "post-1" } }), {
        status: 201,
      });
    },
  });
  const result = await client.publishBloggerPost({
    blogId: "owned-blog-1",
    title: "Hello Testagram",
    content: "<p>Hello</p>",
    labels: ["news"],
    idempotencyKey: "blogger-post-key-0001",
  });
  assert.deepEqual(result, { ok: true, data: { id: "post-1" } });
});

test("rejects unsafe idempotency keys before sending", async () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async () => {
      throw new Error("fetch must not be called");
    },
  });
  assert.throws(() => client.publishBloggerPost({
    blogId: "owned-blog-1",
    title: "Hello",
    content: "Hello",
    idempotencyKey: "bad key",
  }), /Idempotency-Key/);
});

test("endpoint registry exposes only current Main Worker OpenAPI paths", () => {
  assert.equal(endpoints.mobileBloggerAuthorizationStart, "/api/mobile/blogger/authorization/start");
  assert.equal(endpoints.publicPosts, "/api/public/posts");
  assert.equal(endpoints.refreshBloggerBlogs, "/api/blogs/refresh");
  assert.equal(endpoints.bloggerSyncStatus, "/api/blogs/sync-status");
  assert.equal(endpoints.publishBloggerPost, "/api/posts");
  assert.equal(endpoints.updateMemberProfile, "/api/profiles/link");
  assert.equal(endpoints.bloggerMediaUploadStatus, "/api/media/upload-status");
  assert.equal(endpoints.ownedBloggerMedia, "/api/media");
  assert.equal(endpoints.publicTopics, "/api/public/topics");
  assert.equal(endpoints.suggestedMembers, "/api/members/suggested");
  assert.equal(endpoints.notifications, "/api/notifications");
  assert.equal(endpoints.notificationsRead, "/api/notifications/read");
  assert.equal(endpoints.homeFeed, undefined);
  assert.equal(endpoints.socialPosts, undefined);
});
