import test from "node:test";
import assert from "node:assert/strict";
import { AiChili, AiChiliError, AssetPresets, DEFAULT_USER_AGENT } from "../dist/index.js";
import { AiChiliMcpServer } from "../dist/mcp/server.js";

function makeMockFetch(handler) {
  const calls = [];
  const fetchFn = async (url, init = {}) => {
    const headers = Object.fromEntries(
      Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), String(v)]),
    );
    const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
    calls.push({ url: String(url), method: init.method || "GET", headers, body });
    const res = await handler({ url: String(url), method: init.method || "GET", headers, body });
    if (res instanceof Response) return res;
    return new Response(JSON.stringify(res.json ?? {}), {
      status: res.status ?? 200,
      headers: { "content-type": "application/json", ...(res.headers ?? {}) },
    });
  };
  return { fetchFn, calls };
}

test("Token Router routes SFW/NSFW hosts with apiKey and auto-routes chgs_* grants through character API", async () => {
  const { fetchFn, calls } = makeMockFetch(({ url }) => {
    if (url.endsWith("/voice/speech")) {
      return new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { "content-type": "audio/mpeg" },
      });
    }
    if (url.includes("/music/generations/mus_1")) {
      return { json: { id: "mus_1", status: "succeeded", audio_url: "https://cdn/track.mp3" } };
    }
    if (url.includes("/music/generations")) {
      return { json: { id: "mus_1", status: "queued" } };
    }
    return { json: { ok: true, choices: [{ message: { content: "hi" } }] } };
  });

  // 1. Direct API key SFW -> token-api.aichili.ai
  const chili = new AiChili({ apiKey: "chili_sk_test", rating: "sfw", fetch: fetchFn });
  await chili.router.chat({ model: "chili/auto", messages: [{ role: "user", content: "hi" }] });
  assert.equal(calls[0].url, "https://token-api.aichili.ai/v1/chat/completions");
  assert.equal(calls[0].headers["authorization"], "Bearer chili_sk_test");
  assert.equal(calls[0].headers["user-agent"], DEFAULT_USER_AGENT);

  // 2. Direct API key NSFW -> token-api.aichili.red
  chili.setRating("nsfw");
  await chili.router.images.generate({ prompt: "cyberpunk neon" });
  assert.equal(calls[1].url, "https://token-api.aichili.red/v1/images/generations");

  // 3. Delegated Game OAuth grant (chgs_*) auto-routes via character.aichili.ai/api/pet/v1/router/*
  const gameClient = new AiChili({
    accessToken: "chgs_player_grant_token",
    rating: "nsfw",
    fetch: fetchFn,
  });
  await gameClient.router.chat({ model: "chili/auto", messages: [{ role: "user", content: "yo" }] });
  assert.equal(calls[2].url, "https://character.aichili.ai/api/pet/v1/router/chat/completions");
  assert.equal(calls[2].headers["authorization"], "Bearer chgs_player_grant_token");
  assert.equal(calls[2].headers["x-aichili-content-rating"], "nsfw");

  // Binary voice speech + async music poll
  const audio = await gameClient.router.voice.speak({ input: "Charge!" });
  assert.deepEqual([...audio], [1, 2, 3]);
  const song = await gameClient.router.music.generateAndWait(
    { prompt: "synthwave battle", instrumental: true },
    { intervalMs: 1 },
  );
  assert.equal(song.status, "succeeded");
  assert.equal(calls[4].body.lyrics, "[Instrumental]");
});

test("OAuth PKCE, confidential secret exchange, Alternatives requireOrCreate & WrappedAlternative", async () => {
  let altListCount = 0;
  const { fetchFn, calls } = makeMockFetch(({ url, method }) => {
    if (url.endsWith("/v1/oauth/token")) {
      return {
        json: {
          access_token: "chgs_exchanged_123",
          refresh_token: "chgr_refresh_123",
          token_type: "Bearer",
          expires_in: 3600,
          scopes: ["characters:read", "alternatives:read", "alternatives:write", "wallet:spend", "router:use"],
          game_id: "g1",
          game_slug: "star-rpg",
          owner_id: "u1",
          spend_cap_credits: 200,
          credits_spent: 0,
        },
      };
    }
    if (method === "GET" && url.includes("/alternatives?")) {
      altListCount += 1;
      return { json: { alternatives: [] } };
    }
    if (method === "POST" && url.endsWith("/alternatives/quote")) {
      return { json: { credits_total: 6, planning_credits: 1, balance_credits: 100, can_afford: true, nsfw: false, items: [] } };
    }
    if (method === "POST" && url.endsWith("/alternatives")) {
      return {
        json: {
          alternative: {
            id: "alt_1",
            character_id: "char_1",
            game_slug: "star-rpg",
            label: "Star Pilot",
            role: "main",
            status: "ready",
            nsfw: false,
            metadata: { hp: 140, attack: 32 },
            assets: [
              {
                id: "a1",
                slot_key: "walk_sheet",
                kind: "sprite_sheet",
                category: "sprite",
                status: "ready",
                media_url: "https://cdn/sheet.png",
                metadata: { atlas: { format: "aichili-sprite-atlas-v1", columns: 4, rows: 4 } },
              },
            ],
          },
        },
      };
    }
    return { json: {} };
  });

  const chili = new AiChili({
    gameSlug: "star-rpg",
    clientId: "chg_abc",
    clientSecret: "chgk_secret",
    fetch: fetchFn,
  });

  const connect = await chili.oauth.buildConnectUrl({ redirectUri: "https://game.example.com/cb" });
  assert.ok(connect.url.includes("client_id=chg_abc"));
  assert.ok(connect.url.includes("router%3Ause"));
  assert.ok(connect.codeVerifier.length >= 43);

  const tok = await chili.oauth.exchangeCode({
    code: "chgc_1",
    codeVerifier: connect.codeVerifier,
    redirectUri: "https://game.example.com/cb",
  });
  assert.equal(tok.access_token, "chgs_exchanged_123");
  assert.equal(calls[0].body.client_secret, "chgk_secret");
  assert.equal(chili.http.accessToken, "chgs_exchanged_123");

  const alt = await chili.alternatives.requireOrCreate(
    "char_1",
    {
      role: "main",
      assets: [AssetPresets.portrait(), AssetPresets.walkSpriteSheet4Dir()],
    },
    { confirmQuote: (q) => q.can_afford },
  );
  assert.equal(altListCount, 1);
  assert.equal(alt.id, "alt_1");
  assert.equal(alt.metadata.hp, 140);
  assert.equal(alt.spriteAtlas("walk_sheet")?.format, "aichili-sprite-atlas-v1");
  assert.equal(alt.mediaUrl("walk_sheet"), "https://cdn/sheet.png");
});

test("Studio wallet, ChiliCut/OnlyChili Cinema routing, AiChiliError, and MCP server tools", async () => {
  const { fetchFn, calls } = makeMockFetch(({ url }) => {
    if (url.includes("/v1/credits")) return { json: { balance_credits: 500 } };
    if (url.includes("/v1/feed/trending")) return { json: { items: [{ id: "v1" }] } };
    if (url.includes("/v1/posts")) return { json: { items: [{ id: "p1" }] } };
    if (url.includes("/v1/games")) return { json: { games: [{ slug: "rpg" }] } };
    if (url.includes("/v1/public/models")) return { json: { data: [{ id: "chili/auto" }] } };
    if (url.includes("/fail")) {
      return { status: 402, json: { detail: { code: "game_spend_cap_exceeded", message: "Cap hit" } } };
    }
    return { json: {} };
  });

  const chili = new AiChili({ accessToken: "eyJ.user.jwt", rating: "sfw", fetch: fetchFn });
  const credits = await chili.studio.getCredits();
  assert.equal(credits.balance_credits, 500);
  assert.equal(calls[0].url, "https://videoapi.aichili.ai/v1/credits");

  await chili.cinema.feed.trending({ limit: 5 });
  assert.equal(calls[1].url, "https://api.chilicut.tv/v1/feed/trending?limit=5");

  await chili.cinema.posts.list({ limit: 3 }, { rating: "nsfw" });
  assert.equal(calls[2].url, "https://api.chilicut.red/v1/posts?limit=3");

  await assert.rejects(
    () => chili.http.requestJson("character", "GET", "/fail"),
    (err) => err instanceof AiChiliError && err.status === 402 && err.code === "game_spend_cap_exceeded",
  );

  // MCP JSON-RPC protocol verification
  const mcp = new AiChiliMcpServer(chili);
  const initRes = await mcp.handleMessage({ jsonrpc: "2.0", id: 1, method: "initialize" });
  assert.equal(initRes?.result?.serverInfo?.name, "aichili-sdk-mcp");

  const listRes = await mcp.handleMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.ok(listRes?.result?.tools?.length >= 14);

  const callRes = await mcp.handleMessage({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "aichili_router_models", arguments: { publicOnly: true } },
  });
  assert.ok(callRes?.result?.content?.[0]?.text?.includes("chili/auto"));

  const gamesRes = await mcp.handleMessage({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "aichili_games_list", arguments: {} },
  });
  assert.ok(gamesRes?.result?.content?.[0]?.text?.includes("rpg"));

  // Regression tests for audit findings:
  // 1. Delegated chgs_* client routes publicModels() & hello() to token-api.aichili.ai (NOT character API),
  //    never leaks chgs_* to Cinema/Studio, and rejects console-only wallet() with 403 user_session_required.
  const gameClient = new AiChili({ accessToken: "chgs_game_tok", rating: "sfw", fetch: fetchFn });
  await gameClient.router.publicModels();
  assert.equal(calls.at(-1).url, "https://token-api.aichili.ai/v1/public/models");
  assert.equal(calls.at(-1).headers["authorization"], undefined);
  await gameClient.cinema.feed.trending({ limit: 2 });
  assert.equal(calls.at(-1).url, "https://api.chilicut.tv/v1/feed/trending?limit=2");
  assert.equal(calls.at(-1).headers["authorization"], undefined);
  await gameClient.studio.getRegistry("available");
  assert.equal(calls.at(-1).headers["authorization"], undefined);

  await assert.rejects(
    () => gameClient.router.wallet(),
    (err) => err instanceof AiChiliError && err.status === 403 && err.code === "user_session_required",
  );

  // 2. Studio getRegistry() hits /v1/registry?scope=available
  await chili.studio.getRegistry("available");
  assert.equal(calls.at(-1).url, "https://videoapi.aichili.ai/v1/registry?scope=available");

  // 3. Characters multipart uploadReference & uploadVoice
  await chili.characters.uploadReference({
    file: new Uint8Array([137, 80, 78, 71]),
    filename: "hero.png",
    kind: "image",
  });
  assert.equal(calls.at(-1).url, "https://character.aichili.ai/api/pet/v1/references/upload");
  assert.ok(calls.at(-1).body instanceof FormData);

  await chili.characters.uploadVoice({
    file: new Uint8Array([82, 73, 70, 70]),
    filename: "voice.wav",
  });
  assert.equal(calls.at(-1).url, "https://character.aichili.ai/api/pet/v1/voices/upload");
  assert.ok(calls.at(-1).body instanceof FormData);

  // 4. MCP image & video schemas match OpenAiImageGenerationIn (size) & GatewayVideoGenerationIn (no resolution)
  const imgTool = listRes.result.tools.find((t) => t.name === "aichili_router_image");
  const vidTool = listRes.result.tools.find((t) => t.name === "aichili_router_video_generate");
  assert.ok("size" in imgTool.inputSchema.properties);
  assert.ok(!("aspect_ratio" in imgTool.inputSchema.properties));
  assert.ok(!("resolution" in vidTool.inputSchema.properties));
  assert.equal(listRes.result.tools.length, 15);
});
