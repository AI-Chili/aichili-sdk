import { AlternativesResource } from "./alternatives.js";
import { CharactersResource } from "./characters.js";
import { CinemaResource } from "./cinema.js";
import { GamesResource } from "./games.js";
import { HttpTransport, stripTrailingSlash } from "./http.js";
import { OAuthResource } from "./oauth.js";
import { TokenRouterResource } from "./router.js";
import { StudioResource } from "./studio.js";
import type { AiChiliConfig, ContentRating } from "./types.js";

/**
 * Unified AI Chili Ecosystem SDK Client.
 *
 * Covers all 4 ecosystem surfaces under one auth-aware client:
 * - `chili.router`       — Token Router (LLM, image, video, voice, music; auto-routes via player's `chgs_*` game grant!)
 * - `chili.characters`   — Characters, outfits, clips, dialogue, rooms, director, scrapbook
 * - `chili.alternatives` — Game-adapted Character Alternatives (sprites, scenes, videos, RPG stats)
 * - `chili.games`        — Game Developer Portal app management & stats (`https://game.aichili.ai`)
 * - `chili.oauth`        — OAuth 2.0 PKCE + confidential `clientSecret` & player grants
 * - `chili.studio`       — Video Studio jobs, uploads, assets & unified Red Chili wallet
 * - `chili.cinema`       — ChiliCut (`api.chilicut.tv`) & OnlyChili (`api.chilicut.red`) feeds, videos, posts & channels
 */
export class AiChili {
  readonly http: HttpTransport;
  readonly router: TokenRouterResource;
  readonly characters: CharactersResource;
  readonly alternatives: AlternativesResource;
  readonly games: GamesResource;
  readonly oauth: OAuthResource;
  readonly studio: StudioResource;
  readonly cinema: CinemaResource;

  constructor(config: AiChiliConfig = {}) {
    this.http = new HttpTransport(config);
    this.router = new TokenRouterResource(this.http);
    this.characters = new CharactersResource(this.http);
    this.alternatives = new AlternativesResource(this.http);
    this.games = new GamesResource(this.http);
    this.oauth = new OAuthResource(this.http);
    this.studio = new StudioResource(this.http);
    this.cinema = new CinemaResource(this.http);
  }

  /** Convenience alias to `this.studio` for unified wallet/credit checks. */
  get wallet(): StudioResource {
    return this.studio;
  }

  setApiKey(apiKey: string | undefined): this {
    this.http.apiKey = apiKey;
    return this;
  }

  setAccessToken(accessToken: string | undefined): this {
    this.http.accessToken = accessToken;
    return this;
  }

  setRating(rating: ContentRating): this {
    this.http.rating = rating;
    return this;
  }

  setGameSlug(gameSlug: string | undefined): this {
    this.http.gameSlug = gameSlug;
    return this;
  }

  setStudioBaseUrl(url: string): this {
    this.http.studioBaseUrl = stripTrailingSlash(url);
    return this;
  }
}
