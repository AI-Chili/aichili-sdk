import { HttpTransport, sleep } from "./http.js";
import { WrappedAlternative } from "./presets.js";
import type {
  Alternative,
  AlternativeAppendRequest,
  AlternativeCreateSpec,
  AlternativeQuote,
  PollOptions,
  RequestOptions,
  RequireOrCreateOptions,
} from "./types.js";

function normalizeCreateSpec(
  spec: AlternativeCreateSpec,
  defaultGameSlug?: string,
): Record<string, unknown> {
  const gameSlug = spec.game_slug ?? spec.gameSlug ?? defaultGameSlug;
  if (!gameSlug) {
    throw new Error("gameSlug is required (pass in AiChili config or AlternativeCreateSpec)");
  }
  const out: Record<string, unknown> = {
    game_slug: gameSlug,
    role: spec.role ?? "main",
    nsfw: spec.nsfw ?? false,
  };
  if (spec.label !== undefined) out.label = spec.label;
  if (spec.world_context ?? spec.worldContext) {
    out.world_context = spec.world_context ?? spec.worldContext;
  }
  if (spec.art_style_prompt ?? spec.artStylePrompt) {
    out.art_style_prompt = spec.art_style_prompt ?? spec.artStylePrompt;
  }
  if (spec.metadata_schema ?? spec.metadataSchema) {
    out.metadata_schema = spec.metadata_schema ?? spec.metadataSchema;
  }
  if (spec.metadata_hints ?? spec.metadataHints) {
    out.metadata_hints = spec.metadata_hints ?? spec.metadataHints;
  }
  if (spec.assets !== undefined) out.assets = spec.assets;
  return out;
}

export class AlternativesResource {
  constructor(private readonly http: HttpTransport) {}

  async list(
    characterId: string,
    filter?: { gameSlug?: string },
    opts?: RequestOptions,
  ): Promise<WrappedAlternative[]> {
    const slug = filter?.gameSlug ?? this.http.gameSlug;
    const res = await this.http.requestJson<{ alternatives?: Alternative[] } | Alternative[]>(
      "character",
      "GET",
      `/v1/characters/${encodeURIComponent(characterId)}/alternatives`,
      undefined,
      { ...opts, query: { ...opts?.query, game_slug: slug } },
    );
    const items = Array.isArray(res) ? res : (res.alternatives ?? []);
    return items.map((a) => new WrappedAlternative(a));
  }

  async quote(
    characterId: string,
    spec: AlternativeCreateSpec,
    opts?: RequestOptions,
  ): Promise<AlternativeQuote> {
    const body = normalizeCreateSpec(spec, this.http.gameSlug);
    return this.http.requestJson<AlternativeQuote>(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/alternatives/quote`,
      body,
      opts,
    );
  }

  async create(
    characterId: string,
    spec: AlternativeCreateSpec,
    opts?: RequestOptions,
  ): Promise<{ alternative: WrappedAlternative; wallet?: Record<string, unknown> }> {
    const body = normalizeCreateSpec(spec, this.http.gameSlug);
    const res = await this.http.requestJson<{
      alternative: Alternative;
      wallet?: Record<string, unknown>;
    }>("character", "POST", `/v1/characters/${encodeURIComponent(characterId)}/alternatives`, body, {
      ...opts,
      idempotencyKey: opts?.idempotencyKey ?? spec.idempotencyKey,
    });
    return {
      alternative: new WrappedAlternative(res.alternative),
      wallet: res.wallet,
    };
  }

  async get(
    characterId: string,
    alternativeId: string,
    opts?: RequestOptions & { sync?: boolean },
  ): Promise<WrappedAlternative> {
    const res = await this.http.requestJson<Alternative>(
      "character",
      "GET",
      `/v1/characters/${encodeURIComponent(characterId)}/alternatives/${encodeURIComponent(alternativeId)}`,
      undefined,
      { ...opts, query: { ...opts?.query, sync: opts?.sync ? "true" : undefined } },
    );
    return new WrappedAlternative(res);
  }

  async waitFor(
    characterId: string,
    alternativeId: string,
    opts?: PollOptions & RequestOptions,
  ): Promise<WrappedAlternative> {
    const interval = opts?.intervalMs ?? 2500;
    const deadline = Date.now() + (opts?.timeoutMs ?? 300_000);
    while (true) {
      const wrapped = await this.get(characterId, alternativeId, { ...opts, sync: true });
      opts?.onUpdate?.(wrapped.raw as unknown as Record<string, unknown>);
      if (wrapped.status === "ready" || wrapped.status === "partial" || wrapped.status === "failed") {
        return wrapped;
      }
      if (Date.now() >= deadline) {
        throw new Error(`Timed out waiting for Alternative ${alternativeId}`);
      }
      await sleep(interval, opts?.signal);
    }
  }

  async createAndWait(
    characterId: string,
    spec: AlternativeCreateSpec,
    opts?: PollOptions & RequestOptions,
  ): Promise<WrappedAlternative> {
    const { alternative } = await this.create(characterId, spec, opts);
    if (
      alternative.status === "ready" ||
      alternative.status === "partial" ||
      alternative.status === "failed"
    ) {
      return alternative;
    }
    return this.waitFor(characterId, alternative.id, opts);
  }

  /**
   * Check whether a ready Alternative exists for `(characterId, gameSlug, role)`.
   * Reuses an existing ready Alternative unless `forceCreate` is set; otherwise quotes,
   * optionally invokes `confirmQuote`, creates, and polls until ready.
   */
  async requireOrCreate(
    characterId: string,
    spec: AlternativeCreateSpec,
    opts?: RequireOrCreateOptions & RequestOptions,
  ): Promise<WrappedAlternative> {
    const gameSlug = spec.game_slug ?? spec.gameSlug ?? this.http.gameSlug;
    if (!opts?.forceCreate) {
      const existing = await this.list(characterId, { gameSlug }, opts);
      const match = existing.find(
        (alt) =>
          alt.status === "ready" &&
          (!spec.role || alt.role === spec.role) &&
          (!spec.label || alt.label === spec.label),
      );
      if (match) return match;
    }

    if (opts?.confirmQuote) {
      const quote = await this.quote(characterId, spec, opts);
      const approved = await opts.confirmQuote(quote);
      if (!approved) {
        throw new Error("Alternative creation declined by confirmQuote callback");
      }
    }

    return this.createAndWait(characterId, spec, {
      ...opts,
      intervalMs: opts?.pollIntervalMs,
      onUpdate: opts?.onUpdate
        ? (snap) => opts.onUpdate?.(snap as unknown as Alternative)
        : undefined,
    });
  }

  async quoteAppend(
    characterId: string,
    alternativeId: string,
    req: AlternativeAppendRequest,
    opts?: RequestOptions,
  ): Promise<AlternativeQuote> {
    const body = {
      assets: req.assets ?? [],
      metadata_patch: req.metadata_patch ?? req.metadataPatch,
      nsfw: req.nsfw,
    };
    return this.http.requestJson<AlternativeQuote>(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/alternatives/${encodeURIComponent(alternativeId)}/assets/quote`,
      body,
      opts,
    );
  }

  async append(
    characterId: string,
    alternativeId: string,
    req: AlternativeAppendRequest,
    opts?: RequestOptions,
  ): Promise<{ alternative: WrappedAlternative; wallet?: Record<string, unknown> }> {
    const body = {
      assets: req.assets ?? [],
      metadata_patch: req.metadata_patch ?? req.metadataPatch,
      nsfw: req.nsfw,
    };
    const res = await this.http.requestJson<{
      alternative: Alternative;
      wallet?: Record<string, unknown>;
    }>(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/alternatives/${encodeURIComponent(alternativeId)}/assets`,
      body,
      opts,
    );
    return {
      alternative: new WrappedAlternative(res.alternative),
      wallet: res.wallet,
    };
  }

  async appendAndWait(
    characterId: string,
    alternativeId: string,
    req: AlternativeAppendRequest,
    opts?: PollOptions & RequestOptions,
  ): Promise<WrappedAlternative> {
    const { alternative } = await this.append(characterId, alternativeId, req, opts);
    if (
      alternative.status === "ready" ||
      alternative.status === "partial" ||
      alternative.status === "failed"
    ) {
      return alternative;
    }
    return this.waitFor(characterId, alternativeId, opts);
  }

  async patchMetadata(
    characterId: string,
    alternativeId: string,
    patch: {
      label?: string;
      role?: string;
      metadataPatch?: Record<string, unknown>;
      metadataReplace?: Record<string, unknown>;
    },
    opts?: RequestOptions,
  ): Promise<WrappedAlternative> {
    const body: Record<string, unknown> = {};
    if (patch.label !== undefined) body.label = patch.label;
    if (patch.role !== undefined) body.role = patch.role;
    if (patch.metadataPatch !== undefined) body.metadata_patch = patch.metadataPatch;
    if (patch.metadataReplace !== undefined) body.metadata_replace = patch.metadataReplace;
    const res = await this.http.requestJson<Alternative>(
      "character",
      "PATCH",
      `/v1/characters/${encodeURIComponent(characterId)}/alternatives/${encodeURIComponent(alternativeId)}`,
      body,
      opts,
    );
    return new WrappedAlternative(res);
  }

  async retryAsset(
    characterId: string,
    alternativeId: string,
    assetId: string,
    opts?: RequestOptions,
  ): Promise<WrappedAlternative> {
    const res = await this.http.requestJson<{ alternative: Alternative }>(
      "character",
      "POST",
      `/v1/characters/${encodeURIComponent(characterId)}/alternatives/${encodeURIComponent(alternativeId)}/assets/${encodeURIComponent(assetId)}/retry`,
      {},
      opts,
    );
    return new WrappedAlternative(res.alternative);
  }

  async deleteAsset(
    characterId: string,
    alternativeId: string,
    assetId: string,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "DELETE",
      `/v1/characters/${encodeURIComponent(characterId)}/alternatives/${encodeURIComponent(alternativeId)}/assets/${encodeURIComponent(assetId)}`,
      undefined,
      opts,
    );
  }

  async delete(
    characterId: string,
    alternativeId: string,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "character",
      "DELETE",
      `/v1/characters/${encodeURIComponent(characterId)}/alternatives/${encodeURIComponent(alternativeId)}`,
      undefined,
      opts,
    );
  }
}
