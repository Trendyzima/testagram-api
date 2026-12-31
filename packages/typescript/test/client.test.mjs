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

test("records bounded qualified post views through Main", async () => {
  const requests = [];
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async (url, init) => {
      requests.push({ url: String(url), init });
      return new Response('{"recorded":1,"views":{}}', { status: 200 });
    },
  });
  const postKey = "https://creator.blogspot.com/2026/12/video.html";
  await client.recordQualifiedPostViews([postKey, postKey, ""]);
  assert.equal(requests.length, 1);
  assert.equal(new URL(requests[0].url).pathname, "/api/post-views");
  assert.deepEqual(JSON.parse(String(requests[0].init.body)), { postKeys: [postKey] });
  assert.equal(new Headers(requests[0].init.headers).get("authorization"), "Bearer main-access-token");
});

test("rejects empty qualified post-view batches before fetch", () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async () => { throw new Error("fetch must not run"); },
  });
  assert.throws(() => client.recordQualifiedPostViews([]), /At least one valid post key/);
  assert.throws(() => client.recordQualifiedPostViews([""]), /At least one valid post key/);
});

test("uses canonical Main post keys for Reels engagement and comments", async () => {
  const requests = [];
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async (url, init) => {
      requests.push({ url: String(url), init });
      return new Response("{}", { status: init.method === "POST" ? 201 : 200 });
    },
  });
  const postKey = "https://creator.blogspot.com/2026/12/video.html";
  await client.getFeedEngagement([postKey]);
  await client.setPostLiked(postKey, true);
  await client.setPostLiked(postKey, false);
  await client.setPostReposted(postKey, true);
  await client.setPostReposted(postKey, false);
  await client.getPostComments(postKey);
  await client.createPostComment(postKey, "Nice video");
  await client.deletePostComment("comment-1");

  assert.deepEqual(requests.map((request) => new URL(request.url).pathname), [
    "/api/feed/engagement", "/api/reactions", "/api/reactions",
    "/api/reposts", "/api/reposts", "/api/comments",
    "/api/comments", "/api/comments",
  ]);
  assert.equal(new URL(requests[0].url).searchParams.get("postKeys"), postKey);
  assert.deepEqual(JSON.parse(String(requests[1].init.body)), { postKey });
  assert.equal(requests[2].init.method, "DELETE");
  assert.deepEqual(JSON.parse(String(requests[2].init.body)), { postKey });
  assert.deepEqual(JSON.parse(String(requests[6].init.body)), { postKey, body: "Nice video" });
  assert.deepEqual(JSON.parse(String(requests[7].init.body)), { commentId: "comment-1" });
  assert.ok(requests.every(({ init }) =>
    new Headers(init.headers).get("authorization") === "Bearer main-access-token"));
});

test("rejects invalid canonical post keys and comment payloads before network access", () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async () => { throw new Error("fetch must not run"); },
  });
  assert.throws(() => client.setPostLiked("", true), /canonical post key/);
  assert.throws(() => client.setPostReposted("x".repeat(2049), false), /canonical post key/);
  assert.throws(() => client.getPostComments(""), /canonical post key/);
  assert.throws(() => client.createPostComment("https://creator.blogspot.com/post", " "), /comment text/);
  assert.throws(() => client.deletePostComment(""), /comment ID/);
});

test("endpoint registry exposes only current Main Worker OpenAPI paths", () => {
  assert.equal(endpoints.mobileBloggerAuthorizationStart, "/api/mobile/blogger/authorization/start");
  assert.equal(endpoints.publicPosts, "/api/public/posts");
  assert.equal(endpoints.refreshBloggerBlogs, "/api/blogs/refresh");
  assert.equal(endpoints.bloggerSyncStatus, "/api/blogs/sync-status");
  assert.equal(endpoints.publishBloggerPost, "/api/posts");
  assert.equal(endpoints.postViews, "/api/post-views");
  assert.equal(endpoints.feedEngagement, "/api/feed/engagement");
  assert.equal(endpoints.postReactions, "/api/reactions");
  assert.equal(endpoints.postReposts, "/api/reposts");
  assert.equal(endpoints.postComments, "/api/comments");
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


test("covers native member profile, activity, connections and safety routes", async () => {
  const requests = [];
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async (url, init) => {
      requests.push({ url: String(url), init });
      return new Response("{}", { status: 200 });
    },
  });

  await client.getCanonicalPost("https://creator.blogspot.com/2026/12/post.html");
  await client.getCanonicalPostInteractions("https://creator.blogspot.com/2026/12/post.html", "likes", 40, 20);
  await client.getMemberProfile({ userId: "member-1" });
  await client.getMemberProfileLinks("member-1");
  await client.updateMemberProfileLinks([
    { label: "Portfolio", url: "https://creator.example" },
  ]);
  await client.getMemberProfilePosts("member-1", 25, 50);
  await client.getMemberActivity("member-1", "replies", 20, 20);
  await client.getMemberConnections("member-1", "followers", 40, 0);
  await client.followMember("member-2");
  await client.unfollowMember("member-2");
  await client.blockMember("member-2");
  await client.unblockMember("member-2");
  await client.listFollowRequests();
  await client.decideFollowRequest("member-2", true);
  await client.updateMemberProfile({
    username: "creator_1",
    displayName: "Creator One",
    headline: "Video creator",
    profileFields: { Location: "Nairobi" },
    socialLinks: { x: "https://x.com/creator_1" },
  });

  assert.deepEqual(requests.map(({ url }) => new URL(url).pathname), [
    "/api/posts",
    "/api/post-interactions",
    "/api/members",
    "/api/profile/links",
    "/api/profile/links",
    "/api/members/posts",
    "/api/members/activity",
    "/api/followers",
    "/api/follows",
    "/api/follows",
    "/api/blocks",
    "/api/blocks",
    "/api/follow-requests",
    "/api/follow-requests",
    "/api/profiles/link",
  ]);
  assert.equal(new URL(requests[0].url).searchParams.get("postKey"),
    "https://creator.blogspot.com/2026/12/post.html");
  assert.equal(new URL(requests[1].url).searchParams.get("kind"), "likes");
  assert.equal(new URL(requests[1].url).searchParams.get("limit"), "40");
  assert.equal(new URL(requests[1].url).searchParams.get("offset"), "20");
  assert.equal(new URL(requests[3].url).searchParams.toString(), "userId=member-1");
  assert.equal(new URL(requests[5].url).searchParams.toString(),
    "userId=member-1&limit=25&offset=50");
  assert.deepEqual(JSON.parse(String(requests[14].init.body)), {
    username: "creator_1",
    displayName: "Creator One",
    headline: "Video creator",
    profileFields: { Location: "Nairobi" },
    socialLinks: { x: "https://x.com/creator_1" },
  });
  assert.ok(requests.every(({ init }) =>
    new Headers(init.headers).get("authorization") === "Bearer main-access-token"));
});

test("rejects invalid member profile pagination and handles before fetch", async () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async () => { throw new Error("fetch must not be called"); },
  });
  assert.throws(() => client.getMemberProfile({}), /member ID/);
  assert.throws(() => client.getMemberProfilePosts("member-1", 51), /pagination/);
  assert.throws(() => client.getMemberActivity("member-1", "likes"), /activity/);
  assert.throws(() => client.getMemberConnections("member-1", "followers", 30, 10001), /connections/);
  assert.throws(() => client.updateMemberProfile({ username: "bad handle" }), /username/);
});


test("lists, archives and unarchives creator-owned Stories through Main", async () => {
  const requests = [];
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async (url, init) => {
      requests.push({ url: String(url), init });
      return new Response("{}", { status: 200 });
    },
  });
  await client.listStoryArchive(25, "2026-12-29 10:00:00\nstory_123");
  await client.archiveStory("story_123");
  await client.unarchiveStory("story_123");
  assert.deepEqual(requests.map(({ url }) => new URL(url).pathname), [
    "/api/stories/archive", "/api/stories/archive", "/api/stories/archive",
  ]);
  assert.equal(new URL(requests[0].url).searchParams.get("limit"), "25");
  assert.equal(new URL(requests[0].url).searchParams.get("before"), "2026-12-29 10:00:00\nstory_123");
  assert.equal(requests[1].init.method, "POST");
  assert.equal(requests[2].init.method, "DELETE");
  assert.deepEqual(JSON.parse(requests[1].init.body), { storyId: "story_123" });
  assert.deepEqual(JSON.parse(requests[2].init.body), { storyId: "story_123" });
  assert.ok(requests.every(({ init }) =>
    new Headers(init.headers).get("authorization") === "Bearer main-access-token"));
});

test("rejects invalid Story archive IDs and pagination before fetch", () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async () => { throw new Error("fetch must not be called"); },
  });
  assert.throws(() => client.listStoryArchive(51), /Story archive pagination/);
  assert.throws(() => client.archiveStory("../bad"), /Story ID/);
  assert.throws(() => client.unarchiveStory(""), /Story ID/);
});

test("lists, creates and deletes answer citations through the canonical Main route", async () => {
  const requests = [];
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async (url, init) => {
      requests.push({ url: String(url), init });
      return new Response("{}", { status: 200 });
    },
  });
  await client.listAnswerCitations(["answer-1", "answer-1", "answer-2"]);
  await client.createAnswerCitation({
    answerId: "answer-1",
    url: "https://example.org/research",
    title: "Research",
    sourceName: "Example Institute",
  });
  await client.deleteAnswerCitation({ answerId: "answer-1", citationId: "citation-1" });
  assert.deepEqual(requests.map(({ url, init }) => [new URL(url).pathname, init.method]), [
    ["/api/answers/citations", "GET"],
    ["/api/answers/citations", "POST"],
    ["/api/answers/citations", "DELETE"],
  ]);
  assert.equal(new URL(requests[0].url).searchParams.get("answerIds"), "answer-1,answer-2");
  assert.deepEqual(JSON.parse(String(requests[1].init.body)), {
    answerId: "answer-1",
    url: "https://example.org/research",
    title: "Research",
    sourceName: "Example Institute",
    excerpt: "",
  });
  assert.deepEqual(JSON.parse(String(requests[2].init.body)), {
    answerId: "answer-1",
    citationId: "citation-1",
  });
  assert.ok(requests.every(({ init }) =>
    new Headers(init.headers).get("authorization") === "Bearer main-access-token"));
});

test("rejects invalid citation IDs and unsafe source URLs before network access", () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    getAccessToken: () => "main-access-token",
    fetch: async () => { throw new Error("fetch must not run"); },
  });
  assert.throws(() => client.listAnswerCitations([]), /answer ID/);
  assert.throws(() => client.createAnswerCitation({
    answerId: "answer-1",
    url: "http://example.org/source",
  }), /public HTTPS/);
  assert.throws(() => client.createAnswerCitation({
    answerId: "answer-1",
    url: "https://user:secret@example.org/source",
  }), /public HTTPS/);
  assert.throws(() => client.deleteAnswerCitation({
    answerId: "",
    citationId: "citation-1",
  }), /IDs/);
});

test("reads the privacy-minimized global Blogger feed revision without an access token", async () => {
  const client = new TestagramApiClient({
    baseUrl: apiOrigin,
    fetch: async (url, init) => {
      assert.equal(String(url), apiOrigin + endpoints.publicBloggerFeedRevision);
      assert.equal(init.method, "GET");
      assert.equal(new Headers(init.headers).has("authorization"), false);
      return new Response(JSON.stringify({ revision: 17, updatedAt: "2026-12-31 15:30:00" }), { status: 200 });
    },
  });
  const revision = await client.getPublicBloggerFeedRevision();
  assert.deepEqual(revision, { revision: 17, updatedAt: "2026-12-31 15:30:00" });
});
