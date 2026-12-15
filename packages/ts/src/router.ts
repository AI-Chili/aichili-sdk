import { AiChiliError, HttpTransport, sleep } from "./http.js";
import type {
  AnthropicMessagesRequest,
  ChatCompletionRequest,
  ImageGenerationRequest,
  MusicGenerationRequest,
  PollOptions,
  RequestOptions,
  ResponsesRequest,
  VideoGenerationRequest,
  VoiceSpeechRequest,
} from "./types.js";

export class TokenRouterResource {
  constructor(private readonly http: HttpTransport) {}

  private path(directPath: string): string {
    if (this.http.isDelegatedGameGrant() && !this.http.routerBaseUrl) {
      // Delegated Game OAuth tokens route through AI-Chili-Pet's /v1/router/* proxy.
      return directPath.replace(/^\/v1\//, "/v1/router/");
    }
    return directPath;
  }

  /** Health & greeting probe (direct Token Router host). */
  async hello(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("router", "GET", "/api/hello", undefined, { ...opts, auth: false });
  }

  /** Public model catalog (no auth required, respects SFW/NSFW rating). */
  async publicModels(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("router", "GET", "/v1/public/models", undefined, {
      ...opts,
      auth: false,
    });
  }

  /** Authenticated model catalog (works with `chili_sk_*`, JWT, or delegated `chgs_*` token). */
  async models(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("router", "GET", this.path("/v1/models"), undefined, opts);
  }

  /** OpenAI-compatible Chat Completions (`POST /v1/chat/completions`). */
  async chat(
    req: ChatCompletionRequest,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("router", "POST", this.path("/v1/chat/completions"), req, opts);
  }

  /** OpenAI-compatible Responses API (`POST /v1/responses`). */
  async responses(
    req: ResponsesRequest,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("router", "POST", this.path("/v1/responses"), req, opts);
  }

  /** Anthropic-compatible Messages API (`POST /v1/messages`). */
  async messages(
    req: AnthropicMessagesRequest,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("router", "POST", this.path("/v1/messages"), req, opts);
  }

  /** Anthropic-compatible token counting (`POST /v1/messages/count_tokens`). */
  async countTokens(
    req: { model: string; messages: Array<Record<string, unknown>>; system?: unknown },
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "router",
      "POST",
      this.path("/v1/messages/count_tokens"),
      req,
      opts,
    );
  }

  /** Image generation sub-resource (`POST /v1/images/generations`). */
  readonly images = {
    generate: (
      req: ImageGenerationRequest,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("router", "POST", this.path("/v1/images/generations"), req, opts),
  };

  /** Voice TTS synthesis returning raw audio bytes (`POST /v1/voice/speech`). */
  readonly voice = {
    speak: (req: VoiceSpeechRequest, opts?: RequestOptions): Promise<Uint8Array> =>
      this.http.requestBytes("router", "POST", this.path("/v1/voice/speech"), req, opts),
  };

  /** Async video generation (`POST /v1/videos/generations`, `GET /v1/videos/{id}`). */
  readonly videos = {
    generate: (
      req: VideoGenerationRequest,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> =>
      this.http.requestJson("router", "POST", this.path("/v1/videos/generations"), req, opts),

    get: (videoId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "router",
        "GET",
        this.path(`/v1/videos/${encodeURIComponent(videoId)}`),
        undefined,
        opts,
      ),

    wait: async (
      videoId: string,
      opts?: PollOptions & RequestOptions,
    ): Promise<Record<string, unknown>> => {
      const interval = opts?.intervalMs ?? 3000;
      const deadline = Date.now() + (opts?.timeoutMs ?? 600_000);
      while (true) {
        const snap = await this.videos.get(videoId, opts);
        opts?.onUpdate?.(snap);
        const st = String(snap.status ?? "").toLowerCase();
        if (st === "succeeded" || st === "completed" || st === "failed" || st === "cancelled") {
          return snap;
        }
        if (Date.now() >= deadline) {
          throw new Error(`Timed out waiting for video generation ${videoId}`);
        }
        await sleep(interval, opts?.signal);
      }
    },

    generateAndWait: async (
      req: VideoGenerationRequest,
      opts?: PollOptions & RequestOptions,
    ): Promise<Record<string, unknown>> => {
      const created = await this.videos.generate(req, opts);
      const id = String(created.id ?? "");
      if (!id) return created;
      const st = String(created.status ?? "").toLowerCase();
      if (st === "succeeded" || st === "completed" || st === "failed") return created;
      return this.videos.wait(id, opts);
    },
  };

  /** Async music generation (`POST /v1/music/generations`, `GET /v1/music/generations/{id}`). */
  readonly music = {
    generate: (
      req: MusicGenerationRequest,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> => {
      const payload: Record<string, unknown> = { ...req };
      if (req.instrumental && !payload.lyrics) {
        payload.lyrics = "[Instrumental]";
      }
      delete payload.instrumental;
      return this.http.requestJson(
        "router",
        "POST",
        this.path("/v1/music/generations"),
        payload,
        opts,
      );
    },

    get: (musicId: string, opts?: RequestOptions): Promise<Record<string, unknown>> =>
      this.http.requestJson(
        "router",
        "GET",
        this.path(`/v1/music/generations/${encodeURIComponent(musicId)}`),
        undefined,
        opts,
      ),

    wait: async (
      musicId: string,
      opts?: PollOptions & RequestOptions,
    ): Promise<Record<string, unknown>> => {
      const interval = opts?.intervalMs ?? 3000;
      const deadline = Date.now() + (opts?.timeoutMs ?? 300_000);
      while (true) {
        const snap = await this.music.get(musicId, opts);
        opts?.onUpdate?.(snap);
        const st = String(snap.status ?? "").toLowerCase();
        if (st === "succeeded" || st === "completed" || st === "failed" || st === "cancelled") {
          return snap;
        }
        if (Date.now() >= deadline) {
          throw new Error(`Timed out waiting for music generation ${musicId}`);
        }
        await sleep(interval, opts?.signal);
      }
    },

    generateAndWait: async (
      req: MusicGenerationRequest,
      opts?: PollOptions & RequestOptions,
    ): Promise<Record<string, unknown>> => {
      const created = await this.music.generate(req, opts);
      const id = String(created.id ?? "");
      if (!id) return created;
      const st = String(created.status ?? "").toLowerCase();
      if (st === "succeeded" || st === "completed" || st === "failed") return created;
      return this.music.wait(id, opts);
    },
  };

  /** Inspect billing receipt for a Token Router generation (`GET /v1/generation/{id}`). */
  async getReceipt(
    generationId: string,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "router",
      "GET",
      this.path(`/v1/generation/${encodeURIComponent(generationId)}`),
      undefined,
      opts,
    );
  }

  private assertNotDelegatedConsole(path: string): void {
    if (this.http.isDelegatedGameGrant() && !this.http.routerBaseUrl) {
      throw new AiChiliError(
        403,
        "user_session_required",
        "Token Router console endpoints require a user Supabase JWT (eyJ...), not a delegated chgs_* game grant.",
        null,
        path,
      );
    }
  }

  // ---- Console / Management Endpoints (User Supabase Session JWT) ----

  async wallet(opts?: RequestOptions): Promise<Record<string, unknown>> {
    this.assertNotDelegatedConsole("/v1/router/wallet");
    return this.http.requestJson("router", "GET", "/v1/router/wallet", undefined, {
      ...opts,
      directRouter: true,
    });
  }

  readonly keys = {
    list: (opts?: RequestOptions): Promise<Record<string, unknown>> => {
      this.assertNotDelegatedConsole("/v1/router/keys");
      return this.http.requestJson("router", "GET", "/v1/router/keys", undefined, {
        ...opts,
        directRouter: true,
      });
    },
    create: (
      body: Record<string, unknown>,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> => {
      this.assertNotDelegatedConsole("/v1/router/keys");
      return this.http.requestJson("router", "POST", "/v1/router/keys", body, {
        ...opts,
        directRouter: true,
      });
    },
    update: (
      keyId: string,
      body: Record<string, unknown>,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> => {
      const p = `/v1/router/keys/${encodeURIComponent(keyId)}`;
      this.assertNotDelegatedConsole(p);
      return this.http.requestJson("router", "PATCH", p, body, { ...opts, directRouter: true });
    },
    delete: (keyId: string, opts?: RequestOptions): Promise<Record<string, unknown>> => {
      const p = `/v1/router/keys/${encodeURIComponent(keyId)}`;
      this.assertNotDelegatedConsole(p);
      return this.http.requestJson("router", "DELETE", p, undefined, {
        ...opts,
        directRouter: true,
      });
    },
  };

  readonly subKeys = {
    list: (opts?: RequestOptions): Promise<Record<string, unknown>> => {
      this.assertNotDelegatedConsole("/v1/router/sub-keys");
      return this.http.requestJson("router", "GET", "/v1/router/sub-keys", undefined, {
        ...opts,
        directRouter: true,
      });
    },
    create: (
      body: Record<string, unknown>,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> => {
      this.assertNotDelegatedConsole("/v1/router/sub-keys");
      return this.http.requestJson("router", "POST", "/v1/router/sub-keys", body, {
        ...opts,
        directRouter: true,
      });
    },
    delete: (keyId: string, opts?: RequestOptions): Promise<Record<string, unknown>> => {
      const p = `/v1/router/sub-keys/${encodeURIComponent(keyId)}`;
      this.assertNotDelegatedConsole(p);
      return this.http.requestJson("router", "DELETE", p, undefined, {
        ...opts,
        directRouter: true,
      });
    },
  };

  readonly presets = {
    list: (opts?: RequestOptions): Promise<Record<string, unknown>> => {
      this.assertNotDelegatedConsole("/v1/router/presets");
      return this.http.requestJson("router", "GET", "/v1/router/presets", undefined, {
        ...opts,
        directRouter: true,
      });
    },
    upsert: (
      body: Record<string, unknown>,
      opts?: RequestOptions,
    ): Promise<Record<string, unknown>> => {
      this.assertNotDelegatedConsole("/v1/router/presets");
      return this.http.requestJson("router", "PUT", "/v1/router/presets", body, {
        ...opts,
        directRouter: true,
      });
    },
    delete: (slug: string, opts?: RequestOptions): Promise<Record<string, unknown>> => {
      const p = `/v1/router/presets/${encodeURIComponent(slug)}`;
      this.assertNotDelegatedConsole(p);
      return this.http.requestJson("router", "DELETE", p, undefined, {
        ...opts,
        directRouter: true,
      });
    },
  };

  async activity(
    query?: Record<string, string | number | boolean | undefined>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    this.assertNotDelegatedConsole("/v1/router/activity");
    return this.http.requestJson("router", "GET", "/v1/router/activity", undefined, {
      ...opts,
      directRouter: true,
      query: { ...opts?.query, ...query },
    });
  }

  async usageCsv(
    query?: Record<string, string | number | boolean | undefined>,
    opts?: RequestOptions,
  ): Promise<string> {
    this.assertNotDelegatedConsole("/v1/router/usage.csv");
    return this.http.requestText("router", "GET", "/v1/router/usage.csv", undefined, {
      ...opts,
      directRouter: true,
      query: { ...opts?.query, ...query },
    });
  }

  async confirmAge(opts?: RequestOptions): Promise<Record<string, unknown>> {
    this.assertNotDelegatedConsole("/v1/router/age-confirmation");
    return this.http.requestJson("router", "POST", "/v1/router/age-confirmation", {}, {
      ...opts,
      directRouter: true,
    });
  }
}
