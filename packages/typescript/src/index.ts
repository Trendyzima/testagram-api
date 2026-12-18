export type JsonObject = Record<string, unknown>;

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

  delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "DELETE" });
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
  refreshBloggerBlogs: "/api/blogs/refresh",
  bloggerSyncStatus: "/api/blogs/sync-status",
  publishBloggerPost: "/api/posts",
  mediaUploadSession: "/api/media/upload-session",
  mediaUpload: "/api/media/upload",
  mediaDraftSync: "/api/media/draft-sync",
  bloggerMediaDrafts: "/api/media/blogger-drafts",
  updateMemberProfile: "/api/profiles/link",
  bloggerMediaUploadStatus: "/api/media/upload-status",
  ownedBloggerMedia: "/api/media",
  publicTopics: "/api/public/topics",
  suggestedMembers: "/api/members/suggested",
  notifications: "/api/notifications",
  notificationsRead: "/api/notifications/read",
  publicVideos: "/api/public/videos",
  publicBloggerVideo: "/api/public/blogger-video",
} as const;
