import { HttpTransport } from "./http.js";
import type { GameApp, GameStats, RequestOptions } from "./types.js";

export class GamesResource {
  constructor(private readonly http: HttpTransport) {}

  async register(
    body: {
      slug: string;
      name: string;
      art_style_prompt: string;
      world_context?: string;
      description?: string;
      allowed_origins?: string[];
      icon_url?: string;
      homepage_url?: string;
      nsfw_allowed?: boolean;
      default_manifest?: Record<string, unknown>;
    },
    opts?: RequestOptions,
  ): Promise<GameApp> {
    return this.http.requestJson<GameApp>("character", "POST", "/v1/games", body, opts);
  }

  async list(opts?: RequestOptions): Promise<GameApp[]> {
    const res = await this.http.requestJson<{ games?: GameApp[] } | GameApp[]>(
      "character",
      "GET",
      "/v1/games",
      undefined,
      opts,
    );
    return Array.isArray(res) ? res : (res.games ?? []);
  }

  async get(idOrSlug: string, opts?: RequestOptions): Promise<GameApp> {
    return this.http.requestJson<GameApp>(
      "character",
      "GET",
      `/v1/games/${encodeURIComponent(idOrSlug)}`,
      undefined,
      opts,
    );
  }

  async update(
    gameId: string,
    patch: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<GameApp> {
    return this.http.requestJson<GameApp>(
      "character",
      "PATCH",
      `/v1/games/${encodeURIComponent(gameId)}`,
      patch,
      opts,
    );
  }

  async rotateSecret(
    gameId: string,
    opts?: RequestOptions,
  ): Promise<{ client_id: string; client_secret: string }> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/games/${encodeURIComponent(gameId)}/rotate-secret`,
      {},
      opts,
    );
  }

  async stats(gameId: string, opts?: RequestOptions): Promise<GameStats> {
    return this.http.requestJson<GameStats>(
      "character",
      "GET",
      `/v1/games/${encodeURIComponent(gameId)}/stats`,
      undefined,
      opts,
    );
  }

  async archive(gameId: string, opts?: RequestOptions): Promise<{ archived: boolean }> {
    return this.http.requestJson(
      "character",
      "DELETE",
      `/v1/games/${encodeURIComponent(gameId)}`,
      undefined,
      opts,
    );
  }
}
