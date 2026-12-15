import type { AiChiliConfig, ContentRating, RequestOptions } from "./types.js";

export const SDK_VERSION = "0.1.0";
export const DEFAULT_USER_AGENT = `curl/8.4.0 aichili-sdk/${SDK_VERSION}`;

export const DEFAULT_HOSTS = {
  routerSfw: "https://token-api.aichili.ai",
  routerNsfw: "https://token-api.aichili.red",
  characterApi: "https://character.aichili.ai/api/pet",
  characterWeb: "https://character.aichili.ai",
  studio: "https://videoapi.aichili.ai",
  cinemaSfw: "https://api.chilicut.tv",
  cinemaNsfw: "https://api.chilicut.red",
} as const;

export type SurfaceName = "router" | "character" | "studio" | "cinema";

export class AiChiliError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: unknown;
  readonly url: string;

  constructor(status: number, code: string, message: string, detail: unknown, url: string) {
    super(message);
    this.name = "AiChiliError";
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.url = url;
  }
}

export function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export class HttpTransport {
  apiKey?: string;
  accessToken?: string;
  rating: ContentRating;
  gameSlug?: string;
  clientId?: string;
  clientSecret?: string;
  routerBaseUrl?: string;
  characterApiBaseUrl: string;
  characterWebBaseUrl: string;
  studioBaseUrl: string;
  cinemaBaseUrl?: string;
  readonly fetchFn: typeof globalThis.fetch;
  readonly extraHeaders: Record<string, string>;
  readonly timeoutMs: number;

  constructor(config: AiChiliConfig = {}) {
    this.apiKey = config.apiKey;
    this.accessToken = config.accessToken;
    this.rating = config.rating ?? "sfw";
    this.gameSlug = config.gameSlug;
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
    this.routerBaseUrl = config.routerBaseUrl ? stripTrailingSlash(config.routerBaseUrl) : undefined;
    this.characterApiBaseUrl = stripTrailingSlash(
      config.characterApiBaseUrl ?? DEFAULT_HOSTS.characterApi,
    );
    this.characterWebBaseUrl = stripTrailingSlash(
      config.characterWebBaseUrl ?? DEFAULT_HOSTS.characterWeb,
    );
    this.studioBaseUrl = stripTrailingSlash(config.studioBaseUrl ?? DEFAULT_HOSTS.studio);
    this.cinemaBaseUrl = config.cinemaBaseUrl ? stripTrailingSlash(config.cinemaBaseUrl) : undefined;
    this.fetchFn = config.fetch ?? globalThis.fetch.bind(globalThis);
    this.extraHeaders = { ...(config.headers ?? {}) };
    this.timeoutMs = config.timeoutMs ?? 120_000;
  }

  isDelegatedGameGrant(): boolean {
    return typeof this.accessToken === "string" && this.accessToken.startsWith("chgs_");
  }

  resolveBaseUrl(
    surface: SurfaceName,
    ratingOverride?: ContentRating,
    directRouter = false,
  ): string {
    const rating = ratingOverride ?? this.rating;
    if (surface === "router") {
      if (this.routerBaseUrl) return this.routerBaseUrl;
      if (!directRouter && this.isDelegatedGameGrant()) {
        return this.characterApiBaseUrl;
      }
      return rating === "nsfw" ? DEFAULT_HOSTS.routerNsfw : DEFAULT_HOSTS.routerSfw;
    }
    if (surface === "character") {
      return this.characterApiBaseUrl;
    }
    if (surface === "studio") {
      return this.studioBaseUrl;
    }
    if (this.cinemaBaseUrl) return this.cinemaBaseUrl;
    return rating === "nsfw" ? DEFAULT_HOSTS.cinemaNsfw : DEFAULT_HOSTS.cinemaSfw;
  }

  resolveBearer(surface: SurfaceName): string | undefined {
    if (surface === "character") {
      return this.accessToken ?? this.apiKey;
    }
    if (surface === "router") {
      if (this.isDelegatedGameGrant()) return this.accessToken;
      return this.apiKey ?? this.accessToken;
    }
    if (surface === "studio") {
      // Video Studio accepts Supabase JWTs or chili_sk_* API keys, never chgs_* game tokens.
      const userJwt = this.isDelegatedGameGrant() ? undefined : this.accessToken;
      return userJwt ?? this.apiKey;
    }
    // Cinema (ChiliCut / OnlyChili) accepts optional Supabase JWTs; never send chgs_* or chili_sk_*.
    return this.isDelegatedGameGrant() ? undefined : this.accessToken;
  }

  buildUrl(
    surface: SurfaceName,
    path: string,
    query?: Record<string, string | number | boolean | undefined | null>,
    ratingOverride?: ContentRating,
    directRouter = false,
  ): string {
    const base = this.resolveBaseUrl(surface, ratingOverride, directRouter);
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(`${base}${cleanPath}`);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null) {
          url.searchParams.set(k, String(v));
        }
      }
    }
    return url.toString();
  }

  private buildHeaders(
    surface: SurfaceName,
    opts?: RequestOptions,
    hasJsonBody = false,
    authRequired = true,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      "User-Agent": DEFAULT_USER_AGENT,
      ...this.extraHeaders,
    };
    if (hasJsonBody) {
      headers["Content-Type"] = "application/json";
    }
    if (authRequired) {
      const token = this.resolveBearer(surface);
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }
    const rating = opts?.rating ?? this.rating;
    if (surface === "router" && this.isDelegatedGameGrant()) {
      headers["X-AiChili-Content-Rating"] = rating;
    }
    if (opts?.idempotencyKey) {
      headers["Idempotency-Key"] = opts.idempotencyKey;
    }
    if (opts?.headers) {
      Object.assign(headers, opts.headers);
    }
    return headers;
  }

  async requestRaw(
    surface: SurfaceName,
    method: string,
    path: string,
    body?: unknown,
    opts?: RequestOptions & { auth?: boolean; directRouter?: boolean },
  ): Promise<Response> {
    const directRouter = opts?.directRouter ?? opts?.auth === false;
    const url = this.buildUrl(surface, path, opts?.query, opts?.rating, directRouter);
    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
    const isBinary = body instanceof Uint8Array || body instanceof ArrayBuffer;
    const hasJsonBody = body !== undefined && !isFormData && !isBinary;
    const headers = this.buildHeaders(surface, opts, hasJsonBody, opts?.auth ?? true);

    const controller = new AbortController();
    const timeout = opts?.timeoutMs ?? this.timeoutMs;
    const timer = timeout > 0 ? setTimeout(() => controller.abort(), timeout) : undefined;
    if (opts?.signal) {
      if (opts.signal.aborted) {
        controller.abort();
      } else {
        opts.signal.addEventListener("abort", () => controller.abort(), { once: true });
      }
    }

    try {
      const res = await this.fetchFn(url, {
        method,
        headers,
        body:
          body === undefined
            ? undefined
            : isFormData || isBinary
              ? (body as BodyInit)
              : JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) {
        await this.throwForResponse(res, url);
      }
      return res;
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  async requestJson<T = Record<string, unknown>>(
    surface: SurfaceName,
    method: string,
    path: string,
    body?: unknown,
    opts?: RequestOptions & { auth?: boolean; directRouter?: boolean },
  ): Promise<T> {
    const res = await this.requestRaw(surface, method, path, body, opts);
    if (res.status === 204) {
      return {} as T;
    }
    const text = await res.text();
    if (!text) return {} as T;
    return JSON.parse(text) as T;
  }

  async requestText(
    surface: SurfaceName,
    method: string,
    path: string,
    body?: unknown,
    opts?: RequestOptions & { auth?: boolean; directRouter?: boolean },
  ): Promise<string> {
    const res = await this.requestRaw(surface, method, path, body, opts);
    return await res.text();
  }

  async requestBytes(
    surface: SurfaceName,
    method: string,
    path: string,
    body?: unknown,
    opts?: RequestOptions & { auth?: boolean },
  ): Promise<Uint8Array> {
    const res = await this.requestRaw(surface, method, path, body, opts);
    return new Uint8Array(await res.arrayBuffer());
  }

  private async throwForResponse(res: Response, url: string): Promise<never> {
    let parsed: unknown = null;
    const raw = await res.text();
    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      parsed = raw;
    }
    let code = `http_${res.status}`;
    let message = `AI Chili API request failed (${res.status})`;
    if (parsed && typeof parsed === "object") {
      const rec = parsed as Record<string, unknown>;
      const inner =
        rec.detail && typeof rec.detail === "object"
          ? (rec.detail as Record<string, unknown>)
          : rec.error && typeof rec.error === "object"
            ? (rec.error as Record<string, unknown>)
            : rec;
      if (typeof inner.code === "string") code = inner.code;
      else if (typeof inner.type === "string") code = inner.type;
      if (typeof inner.message === "string") message = inner.message;
      else if (typeof rec.detail === "string") message = rec.detail;
      else if (typeof rec.error === "string") message = rec.error;
    } else if (typeof parsed === "string" && parsed.trim()) {
      message = parsed.trim().slice(0, 300);
    }
    throw new AiChiliError(res.status, code, message, parsed, url);
  }
}

export async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return;
  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Aborted"));
      return;
    }
    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      cleanup();
      reject(new Error("Aborted"));
    };
    const cleanup = () => {
      signal?.removeEventListener("abort", onAbort);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
