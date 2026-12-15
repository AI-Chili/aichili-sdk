import { HttpTransport, sleep } from "./http.js";
import type { PollOptions, RequestOptions, StudioGenerationRequest } from "./types.js";

export class StudioResource {
  constructor(private readonly http: HttpTransport) {}

  // ---- Unified AI Chili Wallet & Account ----

  async getCredits(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "GET", "/v1/credits", undefined, opts);
  }

  async getLedger(
    query?: { limit?: number; cursor?: string },
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "GET", "/v1/credits/ledger", undefined, {
      ...opts,
      query: { ...opts?.query, ...query },
    });
  }

  async getMe(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "GET", "/v1/me", undefined, opts);
  }

  async confirmAge(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "POST", "/v1/me/age-confirmation", {}, opts);
  }

  async confirmLikeness(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "POST", "/v1/me/likeness-confirmation", {}, opts);
  }

  // ---- Video Studio Model Registry & Generations ----

  async getRegistry(
    scope: "available" | "console" = "available",
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "GET", "/v1/registry", undefined, {
      ...opts,
      query: { ...opts?.query, scope },
    });
  }

  async planGeneration(
    req: StudioGenerationRequest,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "POST", "/v1/generations/plan", req, opts);
  }

  async createGeneration(
    req: StudioGenerationRequest,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "POST", "/v1/generations", req, opts);
  }

  async listGenerations(
    query?: { limit?: number; cursor?: string; status?: string },
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "GET", "/v1/generations", undefined, {
      ...opts,
      query: { ...opts?.query, ...query },
    });
  }

  async getGeneration(jobId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "studio",
      "GET",
      `/v1/generations/${encodeURIComponent(jobId)}`,
      undefined,
      opts,
    );
  }

  async cancelGeneration(jobId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "studio",
      "POST",
      `/v1/generations/${encodeURIComponent(jobId)}/cancel`,
      {},
      opts,
    );
  }

  async waitForGeneration(
    jobId: string,
    opts?: PollOptions & RequestOptions,
  ): Promise<Record<string, unknown>> {
    const interval = opts?.intervalMs ?? 3000;
    const deadline = Date.now() + (opts?.timeoutMs ?? 900_000);
    while (true) {
      const snap = await this.getGeneration(jobId, opts);
      opts?.onUpdate?.(snap);
      const st = String(snap.status ?? "").toLowerCase();
      if (st === "succeeded" || st === "failed" || st === "cancelled" || st === "blocked") {
        return snap;
      }
      if (Date.now() >= deadline) {
        throw new Error(`Timed out waiting for Studio generation ${jobId}`);
      }
      await sleep(interval, opts?.signal);
    }
  }

  // ---- Assets & Uploads ----

  async presignUpload(
    body: { filename: string; content_type: string; size_bytes: number; kind?: string },
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "POST", "/v1/uploads/presign", body, opts);
  }

  async completeUpload(
    assetId: string,
    body: Record<string, unknown> = {},
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "studio",
      "POST",
      `/v1/uploads/${encodeURIComponent(assetId)}/complete`,
      body,
      opts,
    );
  }

  async abortUpload(assetId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "studio",
      "POST",
      `/v1/uploads/${encodeURIComponent(assetId)}/abort`,
      {},
      opts,
    );
  }

  async listAssets(
    query?: { limit?: number; cursor?: string; kind?: string },
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "GET", "/v1/assets", undefined, {
      ...opts,
      query: { ...opts?.query, ...query },
    });
  }

  async deleteAsset(assetId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "studio",
      "DELETE",
      `/v1/assets/${encodeURIComponent(assetId)}`,
      undefined,
      opts,
    );
  }

  async listApiKeys(opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "GET", "/v1/me/api-keys", undefined, opts);
  }

  async createApiKey(
    body: Record<string, unknown>,
    opts?: RequestOptions,
  ): Promise<Record<string, unknown>> {
    return this.http.requestJson("studio", "POST", "/v1/me/api-keys", body, opts);
  }

  async deleteApiKey(keyId: string, opts?: RequestOptions): Promise<Record<string, unknown>> {
    return this.http.requestJson(
      "studio",
      "DELETE",
      `/v1/me/api-keys/${encodeURIComponent(keyId)}`,
      undefined,
      opts,
    );
  }
}
