import { HttpTransport } from "./http.js";
import { generatePkcePair, randomState } from "./pkce.js";
import type {
  GameScope,
  OAuthConnectUrlResult,
  OAuthTokenResponse,
  RequestOptions,
} from "./types.js";

const DEFAULT_SCOPES: GameScope[] = [
  "characters:read",
  "alternatives:read",
  "alternatives:write",
  "wallet:spend",
  "router:use",
];

export class OAuthResource {
  constructor(private readonly http: HttpTransport) {}

  async buildConnectUrl(params: {
    redirectUri: string;
    clientId?: string;
    scopes?: GameScope[];
    state?: string;
    spendCapCredits?: number;
  }): Promise<OAuthConnectUrlResult> {
    const clientId = params.clientId ?? this.http.clientId;
    if (!clientId) {
      throw new Error("clientId is required (pass in AiChili config or buildConnectUrl)");
    }
    const pkce = await generatePkcePair();
    const state = params.state ?? randomState();
    const scopes = params.scopes ?? DEFAULT_SCOPES;
    const url = new URL(`${this.http.characterWebBaseUrl}/connect`);
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", params.redirectUri);
    url.searchParams.set("code_challenge", pkce.codeChallenge);
    url.searchParams.set("code_challenge_method", pkce.codeChallengeMethod);
    url.searchParams.set("scopes", scopes.join(","));
    url.searchParams.set("state", state);
    if (params.spendCapCredits !== undefined) {
      url.searchParams.set("spend_cap_credits", String(params.spendCapCredits));
    }
    return {
      url: url.toString(),
      codeVerifier: pkce.codeVerifier,
      codeChallenge: pkce.codeChallenge,
      state,
    };
  }

  /**
   * Direct programmatic authorize call (for authenticated user sessions / automated testing).
   */
  async authorize(
    body: {
      client_id?: string;
      redirect_uri: string;
      code_challenge: string;
      scopes?: GameScope[];
      state?: string;
      spend_cap_credits?: number | null;
      confirm_nsfw_18plus?: boolean;
    },
    opts?: RequestOptions,
  ): Promise<{ code: string; redirect_uri: string; state: string | null; expires_in: number }> {
    const clientId = body.client_id ?? this.http.clientId;
    if (!clientId) throw new Error("client_id is required");
    return this.http.requestJson(
      "character",
      "POST",
      "/v1/oauth/authorize",
      { ...body, client_id: clientId, scopes: body.scopes ?? DEFAULT_SCOPES },
      opts,
    );
  }

  /**
   * Exchange an OAuth PKCE authorization code for a player `chgs_*` access token.
   * Automatically stores `access_token` on this `AiChili` client instance.
   */
  async exchangeCode(
    params: {
      code: string;
      codeVerifier: string;
      redirectUri: string;
      clientId?: string;
      clientSecret?: string;
    },
    opts?: RequestOptions,
  ): Promise<OAuthTokenResponse> {
    const clientId = params.clientId ?? this.http.clientId;
    if (!clientId) throw new Error("clientId is required");
    const payload: Record<string, unknown> = {
      grant_type: "authorization_code",
      client_id: clientId,
      code: params.code,
      code_verifier: params.codeVerifier,
      redirect_uri: params.redirectUri,
    };
    const secret = params.clientSecret ?? this.http.clientSecret;
    if (secret) payload.client_secret = secret;
    const token = await this.http.requestJson<OAuthTokenResponse>(
      "character",
      "POST",
      "/v1/oauth/token",
      payload,
      { ...opts, auth: false },
    );
    if (token.access_token) {
      this.http.accessToken = token.access_token;
    }
    return token;
  }

  /** Refresh an expired `chgs_*` access token using its `refresh_token`. */
  async refreshAccessToken(
    params: {
      refreshToken: string;
      clientId?: string;
      clientSecret?: string;
    },
    opts?: RequestOptions,
  ): Promise<OAuthTokenResponse> {
    const clientId = params.clientId ?? this.http.clientId;
    if (!clientId) throw new Error("clientId is required");
    const payload: Record<string, unknown> = {
      grant_type: "refresh_token",
      client_id: clientId,
      refresh_token: params.refreshToken,
    };
    const secret = params.clientSecret ?? this.http.clientSecret;
    if (secret) payload.client_secret = secret;
    const token = await this.http.requestJson<OAuthTokenResponse>(
      "character",
      "POST",
      "/v1/oauth/token",
      payload,
      { ...opts, auth: false },
    );
    if (token.access_token) {
      this.http.accessToken = token.access_token;
    }
    return token;
  }

  async listGrants(opts?: RequestOptions): Promise<Array<Record<string, unknown>>> {
    const res = await this.http.requestJson<
      { grants?: Array<Record<string, unknown>> } | Array<Record<string, unknown>>
    >("character", "GET", "/v1/grants", undefined, opts);
    return Array.isArray(res) ? res : (res.grants ?? []);
  }

  async updateGrant(
    grantId: string,
    patch: { spend_cap_credits?: number | null; scopes?: GameScope[] },
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "PATCH",
      `/v1/grants/${encodeURIComponent(grantId)}`,
      patch,
      opts,
    );
  }

  async revokeGrant(grantId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "DELETE",
      `/v1/grants/${encodeURIComponent(grantId)}`,
      undefined,
      opts,
    );
  }

  /**
   * Browser-only helper: opens the hosted AI Chili character/alternative import popup
   * and resolves once the player selects an Alternative (`postMessage` event).
   */
  openImportPopup(params: {
    gameSlug?: string;
    role?: string;
    origin?: string;
    timeoutMs?: number;
  }): Promise<{ characterId: string; alternativeId: string; alternative?: Record<string, unknown> }> {
    if (typeof window === "undefined") {
      return Promise.reject(new Error("openImportPopup can only be called in a browser"));
    }
    const slug = params.gameSlug ?? this.http.gameSlug;
    if (!slug) return Promise.reject(new Error("gameSlug is required"));
    const url = new URL(`${this.http.characterWebBaseUrl}/import`);
    url.searchParams.set("game", slug);
    url.searchParams.set("origin", params.origin ?? window.location.origin);
    if (params.role) url.searchParams.set("role", params.role);

    const expectedOrigin = new URL(this.http.characterWebBaseUrl).origin;
    const popup = window.open(url.toString(), "aichili_import", "width=520,height=720");
    if (!popup) return Promise.reject(new Error("Popup blocked by browser"));

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error("Import popup timed out"));
      }, params.timeoutMs ?? 300_000);

      const onMessage = (ev: MessageEvent) => {
        if (ev.origin !== expectedOrigin) return;
        const data = ev.data as Record<string, unknown> | null;
        if (!data || data.type !== "aichili:alternative_selected") return;
        cleanup();
        popup.close();
        resolve({
          characterId: String(data.characterId ?? data.character_id ?? ""),
          alternativeId: String(data.alternativeId ?? data.alternative_id ?? ""),
          alternative: data.alternative as Record<string, unknown> | undefined,
        });
      };

      const cleanup = () => {
        clearTimeout(timeout);
        window.removeEventListener("message", onMessage);
      };
      window.addEventListener("message", onMessage);
    });
  }
}
