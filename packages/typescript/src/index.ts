export type JsonObject = Record<string, unknown>;

export interface BloggerFeedRevision {
  revision: number;
  updatedAt: string | null;
}

export interface TestagramApiOptions {
  /** Authoritative Main Worker API origin, e.g. https://api.blueski.top */
  baseUrl: string;
  /** Short-lived Testagram Main Worker access token for the current user session. */
  getAccessToken?: () => string | undefined | Promise<string | undefined>;
  fetch?: typeof fetch;
  headers?: Record<string, string>;
}

export class TestagramApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: unknown,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "TestagramApiError";
  }
}

export class TestagramApiClient {
  private readonly baseUrl: string;
  private readonly fetcher: typeof fetch;

  constructor(private readonly options: TestagramApiOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.fetcher = options.fetch ?? fetch;
  }

  async request<T>(
    path: string,
    init: RequestInit = {},
    authenticated = true,
  ): Promise<T> {
    if (!path.startsWith("/") || path.startsWith("//")) {
      throw new Error("API path must be an absolute path on the configured API origin");
    }
    const headers = new Headers(this.options.headers);
    new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    if (init.body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (authenticated) {
      const token = await this.options.getAccessToken?.();
      if (!token) throw new Error("A Testagram Main access token is required for this operation");
      headers.set("Authorization", `Bearer ${token}`);
    }
    const response = await this.fetcher(`${this.baseUrl}${path}`, {
      ...init,
      headers,
    });
    const requestId = response.headers.get("x-request-id") ?? undefined;
    const raw = response.status === 204 ? "" : await response.text();
    let body: unknown = undefined;
    if (raw) {
      try { body = JSON.parse(raw) as unknown; }
      catch { body = raw; }
    }
    if (!response.ok) {
      const candidate = body && typeof body === "object" ? body as Record<string, unknown> : {};
      const nestedError = candidate.error && typeof candidate.error === "object"
        ? candidate.error as Record<string, unknown>
        : undefined;
      const message = typeof nestedError?.message === "string"
        ? nestedError.message
        : typeof candidate.message === "string"
          ? candidate.message
          : typeof candidate.error === "string"
            ? candidate.error
            : `Testagram API request failed (${response.status})`;
      throw new TestagramApiError(message, response.status, body, requestId);
    }
    return body as T;
  }

  get<T>(path: string, authenticated = true): Promise<T> {
    return this.request<T>(path, { method: "GET" }, authenticated);
  }

  post<T>(path: string, payload?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "POST",
      ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    });
  }

  delete<T>(path: string, payload?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "DELETE",
      ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    });
  }

  listAnswerCitations<T = unknown>(answerIds: string[]): Promise<T> {
    const ids = [...new Set(answerIds.map((id) => id.trim()).filter((id) => id.length > 0 && id.length <= 128))].slice(0, 100);
    if (ids.length === 0) throw new Error("At least one valid answer ID is required");
    return this.get(`/api/answers/citations?answerIds=${encodeURIComponent(ids.join(","))}`, true);
  }

  createAnswerCitation<T = unknown>(input: {
    answerId: string;
    url: string;
    title?: string;
    sourceName?: string;
    excerpt?: string;
  }): Promise<T> {
    const url = new URL(input.url);
    if (!input.answerId.trim() || input.answerId.length > 128 ||
        url.protocol !== "https:" || url.username || url.password ||
        !url.hostname.includes(".") || url.hostname === "localhost" ||
        url.hostname.endsWith(".local") || url.hostname.endsWith(".internal")) {
      throw new Error("A valid answer ID and public HTTPS source URL are required");
    }
    return this.post<T>("/api/answers/citations", {
      answerId: input.answerId.trim(),
      url: url.href,
      title: (input.title ?? "").slice(0, 180),
      sourceName: (input.sourceName ?? "").slice(0, 120),
      excerpt: (input.excerpt ?? "").slice(0, 600),
    });
  }

  deleteAnswerCitation<T = unknown>(input: {
    answerId: string;
    citationId: string;
  }): Promise<T> {
    if (!input.answerId.trim() || input.answerId.length > 128 ||
        !input.citationId.trim() || input.citationId.length > 128) {
      throw new Error("Valid answer and citation IDs are required");
    }
    return this.delete<T>("/api/answers/citations", {
      answerId: input.answerId.trim(),
      citationId: input.citationId.trim(),
    });
  }

  startMobileBloggerAuthorization(input: {
    state: string;
    codeVerifier: string;
  }): Promise<{ ok: true; authorizationUrl: string; expiresIn: number }> {
    if (!/^testagram_mobile_blogger_v1_[A-Za-z0-9_-]{32,128}$/.test(input.state)) {
      throw new Error("Invalid Blogger OAuth state");
    }
    if (!/^[A-Za-z0-9_-]{43,128}$/.test(input.codeVerifier)) {
      throw new Error("Invalid PKCE code verifier");
    }
    return this.request("/api/mobile/blogger/authorization/start", {
      method: "POST",
      body: JSON.stringify({
        state: input.state,
        code_verifier: input.codeVerifier,
      }),
    });
  }

  recordQualifiedPostViews<T = unknown>(postKeys: string[]): Promise<T> {
    const keys = [...new Set(postKeys.map((key) => key.trim()).filter((key) => key.length > 0 && key.length <= 2048))].slice(0, 20);
    if (keys.length === 0) throw new Error("At least one valid post key is required");
    return this.post<T>("/api/post-views", { postKeys: keys });
  }

  getFeedEngagement<T = unknown>(postKeys: string[]): Promise<T> {
    const keys = [...new Set(postKeys.map((key) => key.trim()).filter((key) => key.length > 0 && key.length <= 2048))].slice(0, 100);
    return this.get(`/api/feed/engagement?postKeys=${encodeURIComponent(keys.join(","))}`, true);
  }

  getPostReactions<T = unknown>(postKeys: string[]): Promise<T> {
    const keys = [...new Set(postKeys.map((key) => key.trim()).filter((key) => key.length > 0 && key.length <= 2048))].slice(0, 100);
    return this.get(`/api/reactions?postKeys=${encodeURIComponent(keys.join(","))}`, true);
  }

  setPostLiked<T = unknown>(postKey: string, liked: boolean): Promise<T> {
    const key = postKey.trim();
    if (!key || key.length > 2048) throw new Error("Invalid canonical post key");
    return liked ? this.post<T>("/api/reactions", { postKey: key }) : this.delete<T>("/api/reactions", { postKey: key });
  }

  getPostReposts<T = unknown>(postKeys: string[]): Promise<T> {
    const keys = [...new Set(postKeys.map((key) => key.trim()).filter((key) => key.length > 0 && key.length <= 2048))].slice(0, 100);
    return this.get(`/api/reposts?postKeys=${encodeURIComponent(keys.join(","))}`, true);
  }

  setPostReposted<T = unknown>(postKey: string, reposted: boolean): Promise<T> {
    const key = postKey.trim();
    if (!key || key.length > 2048) throw new Error("Invalid canonical post key");
    return reposted ? this.post<T>("/api/reposts", { postKey: key }) : this.delete<T>("/api/reposts", { postKey: key });
  }

  getPostComments<T = unknown>(postKey: string): Promise<T> {
    const key = postKey.trim();
    if (!key || key.length > 2048) throw new Error("Invalid canonical post key");
    return this.get(`/api/comments?postKey=${encodeURIComponent(key)}`, true);
  }

  createPostComment<T = unknown>(postKey: string, body: string): Promise<T> {
    const key = postKey.trim(), text = body.trim();
    if (!key || key.length > 2048 || !text || text.length > 2000) throw new Error("Invalid post key or comment text");
    return this.post<T>("/api/comments", { postKey: key, body: text });
  }

  deletePostComment<T = unknown>(commentId: string): Promise<T> {
    const id = commentId.trim();
    if (!id || id.length > 128) throw new Error("Invalid comment ID");
    return this.delete<T>("/api/comments", { commentId: id });
  }

  publishBloggerPost<T = unknown>(input: {
    blogId: string;
    title: string;
    content: string;
    labels?: string[];
    idempotencyKey: string;
  }): Promise<T> {
    if (!/^[A-Za-z0-9._:-]{16,128}$/.test(input.idempotencyKey)) {
      throw new Error("Idempotency-Key must contain 16-128 safe characters");
    }
    return this.request<T>("/api/posts", {
      method: "POST",
      headers: { "Idempotency-Key": input.idempotencyKey },
      body: JSON.stringify({
        blogId: input.blogId,
        title: input.title,
        content: input.content,
        labels: input.labels ?? [],
        draft: false,
      }),
    });
  }
  updateMemberProfile<T = unknown>(input: {
    username: string;
    bloggerProfileUrl?: string;
    displayName?: string;
    bio?: string;
    website?: string;
    location?: string;
    headline?: string;
    pronouns?: string;
    profileCategory?: string;
    profileFields?: Record<string, string>;
    socialLinks?: Record<string, string>;
    avatarMediaAssetId?: string;
    coverMediaAssetId?: string;
    clearAvatar?: boolean;
    clearCover?: boolean;
  }): Promise<T> {
    if (!/^[A-Za-z0-9_]{3,24}$/.test(input.username.trim())) {
      throw new Error("Invalid Testagram username");
    }
    return this.post<T>("/api/profiles/link", {
      ...input,
      username: input.username.trim(),
    });
  }

  getMemberProfile<T = unknown>(input: {
    userId?: string; bloggerId?: string; handle?: string; q?: string;
  }): Promise<T> {
    const query = new URLSearchParams();
    for (const key of ['userId', 'bloggerId', 'handle', 'q'] as const) {
      const value = input[key]?.trim();
      if (value) query.set(key, value);
    }
    if (!query.toString()) throw new Error("A member ID, Blogger ID, handle or directory query is required");
    return this.get<T>(`/api/members?${query.toString()}`, true);
  }

  getMemberProfileLinks<T = unknown>(userId: string): Promise<T> {
    if (!userId.trim()) throw new Error("A member ID is required");
    return this.get<T>(`/api/profile/links?userId=${encodeURIComponent(userId)}`, true);
  }

  updateMemberProfileLinks<T = unknown>(links: Array<{label: string; url: string}>): Promise<T> {
    if (links.length > 5 || links.some((item) => {
      if (!item.label.trim() || !item.url.trim()) return true;
      try {
        const url = new URL(item.url.trim());
        return url.protocol !== "https:" || !url.hostname || !!url.username || !!url.password;
      } catch { return true; }
    })) {
      throw new Error("Provide up to five labelled HTTPS profile links");
    }
    return this.post<T>("/api/profile/links", { links });
  }

  getCanonicalPost<T = unknown>(postKey: string): Promise<T> {
    const key = postKey.trim();
    if (!key || key.length > 2048) throw new Error("Invalid canonical post key");
    return this.get<T>(`/api/posts?postKey=${encodeURIComponent(key)}`, true);
  }

  getCanonicalPostInteractions<T = unknown>(
    postKey: string,
    kind: "likes" | "reposts" | "quotes",
    limit = 100,
    offset = 0,
  ): Promise<T> {
    const key = postKey.trim();
    if (!key || key.length > 2048 || !["likes", "reposts", "quotes"].includes(kind) ||
        limit < 1 || limit > 100 || offset < 0 || offset > 10000) {
      throw new Error("Invalid canonical post interactions request");
    }
    const query = new URLSearchParams({
      postKey: key, kind, limit: String(limit), offset: String(offset),
    });
    return this.get<T>(`/api/post-interactions?${query.toString()}`, true);
  }

  getMemberProfilePosts<T = unknown>(userId: string, limit = 20, offset = 0): Promise<T> {
    if (!userId.trim() || limit < 1 || limit > 50 || offset < 0 || offset > 10000) {
      throw new Error("Invalid member post pagination");
    }
    const query = new URLSearchParams({ userId, limit: String(limit), offset: String(offset) });
    return this.get<T>(`/api/members/posts?${query.toString()}`, true);
  }

  getPublicBloggerFeedRevision(): Promise<BloggerFeedRevision> {
    return this.get<BloggerFeedRevision>(endpoints.publicBloggerFeedRevision, false);
  }

  getMemberActivity<T = unknown>(userId: string, kind: "replies" | "reposts", limit = 20, offset = 0): Promise<T> {
    if (!userId.trim() || (kind !== "replies" && kind !== "reposts") ||
        limit < 1 || limit > 40 || offset < 0 || offset > 10000) {
      throw new Error("Invalid member activity request");
    }
    const query = new URLSearchParams({ userId, kind, limit: String(limit), offset: String(offset) });
    return this.get<T>(`/api/members/activity?${query.toString()}`, true);
  }

  getMemberConnections<T = unknown>(userId: string, kind: "followers" | "following", limit = 30, offset = 0): Promise<T> {
    if (!userId.trim() || (kind !== "followers" && kind !== "following") ||
        limit < 1 || limit > 100 || offset < 0 || offset > 10000) {
      throw new Error("Invalid member connections request");
    }
    const query = new URLSearchParams({ userId, limit: String(limit), offset: String(offset) });
    return this.get<T>(`/api/${kind}?${query.toString()}`, true);
  }

  followMember<T = unknown>(userId: string): Promise<T> {
    if (!userId.trim()) throw new Error("A member ID is required");
    return this.post<T>("/api/follows", { userId });
  }

  unfollowMember<T = unknown>(userId: string): Promise<T> {
    if (!userId.trim()) throw new Error("A member ID is required");
    return this.delete<T>("/api/follows", { userId });
  }

  blockMember<T = unknown>(userId: string): Promise<T> {
    if (!userId.trim()) throw new Error("A member ID is required");
    return this.post<T>("/api/blocks", { userId });
  }

  unblockMember<T = unknown>(userId: string): Promise<T> {
    if (!userId.trim()) throw new Error("A member ID is required");
    return this.delete<T>("/api/blocks", { userId });
  }

  listStoryArchive<T = unknown>(limit = 50, before?: string): Promise<T> {
    if (!Number.isInteger(limit) || limit < 1 || limit > 50 ||
        (before !== undefined && before.length > 160)) {
      throw new Error("Invalid Story archive pagination");
    }
    const query = new URLSearchParams({ limit: String(limit) });
    if (before) query.set("before", before);
    return this.get<T>("/api/stories/archive?" + query.toString(), true);
  }

  archiveStory<T = unknown>(storyId: string): Promise<T> {
    const id = storyId.trim();
    if (!id || id.length > 128 || [...id].some((char) => !/[A-Za-z0-9_-]/.test(char))) {
      throw new Error("Invalid Story ID");
    }
    return this.post<T>("/api/stories/archive", { storyId: id });
  }

  unarchiveStory<T = unknown>(storyId: string): Promise<T> {
    const id = storyId.trim();
    if (!id || id.length > 128 || [...id].some((char) => !/[A-Za-z0-9_-]/.test(char))) {
      throw new Error("Invalid Story ID");
    }
    return this.delete<T>("/api/stories/archive", { storyId: id });
  }

  listFollowRequests<T = unknown>(): Promise<T> {
    return this.get<T>("/api/follow-requests", true);
  }

  decideFollowRequest<T = unknown>(requesterId: string, accept: boolean): Promise<T> {
    if (!requesterId.trim()) throw new Error("A requester ID is required");
    return this.post<T>("/api/follow-requests", {
      requesterId,
      action: accept ? "accept" : "reject",
    });
  }

}

/** Reviewed operations from contracts/openapi/testagram-v1.yaml. */
export const endpoints = {
  mobileOAuthStart: "/auth/google/mobile/start",
  mobileAuthExchange: "/api/mobile/auth/exchange",
  mobileAuthRefresh: "/api/mobile/auth/refresh",
  mobileAuthLogout: "/api/mobile/auth/logout",
  mobileAuthSession: "/api/mobile/auth/session",
  mobileBloggerAuthorizationStart: "/api/mobile/blogger/authorization/start",
  me: "/api/me",
  search: "/api/search",
  publicPosts: "/api/public/posts",
  publicBloggerFeedRevision: "/api/public/blogger-feed-revision",
  refreshBloggerBlogs: "/api/blogs/refresh",
  bloggerSyncStatus: "/api/blogs/sync-status",
  publishBloggerPost: "/api/posts",
  mediaUploadSession: "/api/media/upload-session",
  mediaUpload: "/api/media/upload",
  mediaDraftSync: "/api/media/draft-sync",
  bloggerMediaDrafts: "/api/media/blogger-drafts",
  updateMemberProfile: "/api/profiles/link",
  memberProfile: "/api/members",
  memberProfileLinks: "/api/profile/links",
  memberProfilePosts: "/api/members/posts",
  memberActivity: "/api/members/activity",
  memberFollows: "/api/follows",
  memberFollowRequests: "/api/follow-requests",
  storyArchive: "/api/stories/archive",
  memberBlocks: "/api/blocks",
  memberFollowers: "/api/followers",
  memberFollowing: "/api/following",
  bloggerMediaUploadStatus: "/api/media/upload-status",
  ownedBloggerMedia: "/api/media",
  publicTopics: "/api/public/topics",
  suggestedMembers: "/api/members/suggested",
  notifications: "/api/notifications",
  notificationsRead: "/api/notifications/read",
  postViews: "/api/post-views",
  feedEngagement: "/api/feed/engagement",
  postReactions: "/api/reactions",
  postReposts: "/api/reposts",
  postComments: "/api/comments",
  publicVideos: "/api/public/videos",
  publicBloggerVideo: "/api/public/blogger-video",
} as const;
