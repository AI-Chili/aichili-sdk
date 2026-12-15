import { HttpTransport } from "./http.js";
import type { PaginationParams, RequestOptions } from "./types.js";

/**
 * Surface 4: ChiliCut (`api.chilicut.tv` SFW) / OnlyChili (`api.chilicut.red` NSFW) Cinema API.
 */
export class CinemaResource {
  constructor(private readonly http: HttpTransport) {}

  readonly feed = {
    home: (params?: PaginationParams, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/feed/home", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    following: (
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/feed/following", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    shorts: (params?: PaginationParams, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/feed/shorts", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    trending: (
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/feed/trending", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    latest: (params?: PaginationParams, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/feed/latest", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    dramas: (params?: PaginationParams, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/feed/latest/dramas", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    postingCreators: (opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/feed/posting-creators", undefined, opts),
  };

  readonly search = {
    videos: (
      q: string,
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/search", undefined, {
        ...opts,
        query: { ...opts?.query, ...params, q },
      }),

    channels: (
      q: string,
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/search/channels", undefined, {
        ...opts,
        query: { ...opts?.query, ...params, q },
      }),
  };

  readonly videos = {
    mine: (params?: PaginationParams, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/videos/mine", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    get: (videoId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "GET",
        `/v1/videos/${encodeURIComponent(videoId)}`,
        undefined,
        opts,
      ),

    upNext: (videoId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "GET",
        `/v1/videos/${encodeURIComponent(videoId)}/up-next`,
        undefined,
        opts,
      ),

    create: (
      body: Record<string, unknown>,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "POST", "/v1/videos", body, opts),

    update: (
      videoId: string,
      patch: Record<string, unknown>,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "PATCH",
        `/v1/videos/${encodeURIComponent(videoId)}`,
        patch,
        opts,
      ),

    publish: (videoId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/videos/${encodeURIComponent(videoId)}/publish`,
        {},
        opts,
      ),

    unpublish: (videoId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/videos/${encodeURIComponent(videoId)}/unpublish`,
        {},
        opts,
      ),

    delete: (videoId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "DELETE",
        `/v1/videos/${encodeURIComponent(videoId)}`,
        undefined,
        opts,
      ),

    playback: (
      videoId: string,
      body: Record<string, unknown> = {},
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/videos/${encodeURIComponent(videoId)}/playback`,
        body,
        opts,
      ),

    like: (videoId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/videos/${encodeURIComponent(videoId)}/like`,
        {},
        opts,
      ),

    unlike: (videoId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "DELETE",
        `/v1/videos/${encodeURIComponent(videoId)}/like`,
        undefined,
        opts,
      ),

    listComments: (
      videoId: string,
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "GET",
        `/v1/videos/${encodeURIComponent(videoId)}/comments`,
        undefined,
        { ...opts, query: { ...opts?.query, ...params } },
      ),

    addComment: (
      videoId: string,
      body: { body: string; parent_id?: string },
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/videos/${encodeURIComponent(videoId)}/comments`,
        body,
        opts,
      ),
  };

  readonly posts = {
    list: (params?: PaginationParams, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/posts", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    following: (
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/posts/following", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    mine: (params?: PaginationParams, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/studio/posts", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    bookmarks: (
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/me/bookmarks", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    get: (postId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "GET",
        `/v1/posts/${encodeURIComponent(postId)}`,
        undefined,
        opts,
      ),

    create: (
      body: Record<string, unknown>,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "POST", "/v1/posts", body, opts),

    update: (
      postId: string,
      patch: Record<string, unknown>,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "PATCH",
        `/v1/posts/${encodeURIComponent(postId)}`,
        patch,
        opts,
      ),

    publish: (postId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/posts/${encodeURIComponent(postId)}/publish`,
        {},
        opts,
      ),

    delete: (postId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "DELETE",
        `/v1/posts/${encodeURIComponent(postId)}`,
        undefined,
        opts,
      ),

    like: (postId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/posts/${encodeURIComponent(postId)}/like`,
        {},
        opts,
      ),

    bookmark: (postId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/posts/${encodeURIComponent(postId)}/bookmark`,
        {},
        opts,
      ),

    pin: (postId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/posts/${encodeURIComponent(postId)}/pin`,
        {},
        opts,
      ),

    unfurl: (url: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "POST", "/v1/posts/unfurl", { url }, opts),
  };

  readonly channels = {
    me: (opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/channels/me", undefined, opts),

    get: (handle: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "GET",
        `/v1/channels/${encodeURIComponent(handle)}`,
        undefined,
        opts,
      ),

    videos: (
      handle: string,
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "GET",
        `/v1/channels/${encodeURIComponent(handle)}/videos`,
        undefined,
        { ...opts, query: { ...opts?.query, ...params } },
      ),

    posts: (
      handle: string,
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "GET",
        `/v1/channels/${encodeURIComponent(handle)}/posts`,
        undefined,
        { ...opts, query: { ...opts?.query, ...params } },
      ),

    follow: (handle: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "POST",
        `/v1/channels/${encodeURIComponent(handle)}/follow`,
        {},
        opts,
      ),

    unfollow: (handle: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "cinema",
        "DELETE",
        `/v1/channels/${encodeURIComponent(handle)}/follow`,
        undefined,
        opts,
      ),
  };

  readonly library = {
    history: (
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/me/history", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    watchLater: (
      params?: PaginationParams,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/me/watch-later", undefined, {
        ...opts,
        query: { ...opts?.query, ...params },
      }),

    playlists: (opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "GET", "/v1/me/playlists", undefined, opts),

    createPlaylist: (
      body: { title: string; description?: string; visibility?: string },
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("cinema", "POST", "/v1/me/playlists", body, opts),
  };

  async me(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("cinema", "GET", "/v1/me", undefined, opts);
  }

  async confirmAge(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("cinema", "POST", "/v1/me/age-confirmation", {}, opts);
  }

  async notifications(
    params?: PaginationParams,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("cinema", "GET", "/v1/notifications", undefined, {
      ...opts,
      query: { ...opts?.query, ...params },
    });
  }
}
