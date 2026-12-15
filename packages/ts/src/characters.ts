import { HttpTransport } from "./http.js";
import type { RequestOptions } from "./types.js";

export class CharactersResource {
  constructor(private readonly http: HttpTransport) {}

  async sessionInit(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "POST", "/v1/session", {}, opts);
  }

  async getProfile(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "GET", "/v1/account/profile", undefined, opts);
  }

  async updateProfile(
    patch: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "PATCH", "/v1/account/profile", patch, opts);
  }

  async getWallet(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "GET", "/v1/wallet", undefined, opts);
  }

  async list(opts?: RequestOptions): Promise<Array<Record<string, unknown>>> {
    const res = await this.http.requestJson<
      Array<Record<string, unknown>> | { characters?: Array<Record<string, unknown>> }
    >("character", "GET", "/v1/characters", undefined, opts);
    return Array.isArray(res) ? res : (res.characters ?? []);
  }

  async create(
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "POST", "/v1/characters", body, opts);
  }

  async get(characterId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "GET",
      `/v1/characters/${encodeURIComponent(characterId)}`,
      undefined,
      opts,
    );
  }

  async update(
    characterId: string,
    patch: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "PATCH",
      `/v1/characters/${encodeURIComponent(characterId)}`,
      patch,
      opts,
    );
  }

  async delete(characterId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "DELETE",
      `/v1/characters/${encodeURIComponent(characterId)}`,
      undefined,
      opts,
    );
  }

  async listStarters(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "GET", "/v1/templates/starters", undefined, opts);
  }

  async adoptStarter(slug: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/templates/starters/${encodeURIComponent(slug)}/adopt`,
      {},
      opts,
    );
  }

  async discover(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "GET", "/v1/discover/characters", undefined, opts);
  }

  // ---- Outfits / Skins ----

  async listOutfits(characterId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "GET",
      `/v1/characters/${encodeURIComponent(characterId)}/outfits`,
      undefined,
      opts,
    );
  }

  async createOutfit(
    characterId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/outfits`,
      body,
      opts,
    );
  }

  async equipOutfit(
    characterId: string,
    outfitId: string,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/outfits/${encodeURIComponent(outfitId)}/equip`,
      {},
      opts,
    );
  }

  // ---- Dialogue, Clips & Voice ----

  async listMessages(
    characterId: string,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "GET",
      `/v1/characters/${encodeURIComponent(characterId)}/messages`,
      undefined,
      opts,
    );
  }

  async chat(
    characterId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/chat`,
      body,
      opts,
    );
  }

  async speak(
    characterId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/speak`,
      body,
      opts,
    );
  }

  async tts(
    characterId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/tts`,
      body,
      opts,
    );
  }

  async listClips(characterId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "GET",
      `/v1/characters/${encodeURIComponent(characterId)}/clips`,
      undefined,
      opts,
    );
  }

  async createClip(
    characterId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/clips`,
      body,
      opts,
    );
  }

  async stt(body: Record<string, unknown>, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "POST", "/v1/stt", body, opts);
  }

  // ---- Rooms, Director & Scrapbook ----

  async listRooms(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "GET", "/v1/rooms", undefined, opts);
  }

  async createRoom(
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "POST", "/v1/rooms", body, opts);
  }

  async roomTurn(
    roomId: string,
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/rooms/${encodeURIComponent(roomId)}/turns`,
      body,
      opts,
    );
  }

  async directorQuote(
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "POST", "/v1/director/quote", body, opts);
  }

  async directorRender(
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "POST", "/v1/director/render", body, opts);
  }

  async listScrapbook(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("character", "GET", "/v1/scrapbook", undefined, opts);
  }

  async publishScrapbookToCinema(
    scrapbookId: string,
    body: Record<string, unknown> = {},
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "POST",
      `/v1/scrapbook/${encodeURIComponent(scrapbookId)}/publish-onlychili`,
      body,
      opts,
    );
  }
}
