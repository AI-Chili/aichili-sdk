import { AiChili } from "../client.js";
import { SDK_VERSION } from "../http.js";
import { AssetPresets } from "../presets.js";
import type { AlternativeRole, ChatMessage, ContentRating } from "../types.js";

export interface McpToolDef {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export const ECOSYSTEM_MCP_TOOLS: McpToolDef[] = [
  {
    name: "aichili_router_models",
    description: "List available AI Chili Token Router models (LLM, image, video, voice, music).",
    inputSchema: {
      type: "object",
      properties: {
        publicOnly: { type: "boolean", description: "Fetch public catalog without auth." },
        rating: { type: "string", enum: ["sfw", "nsfw"] },
      },
    },
  },
  {
    name: "aichili_router_chat",
    description: "Run an OpenAI-compatible chat completion on AI Chili Token Router (supports chili/auto or any listed model).",
    inputSchema: {
      type: "object",
      required: ["messages"],
      properties: {
        model: { type: "string", default: "chili/auto" },
        messages: { type: "array", items: { type: "object" } },
        temperature: { type: "number" },
        max_tokens: { type: "integer" },
        rating: { type: "string", enum: ["sfw", "nsfw"] },
      },
    },
  },
  {
    name: "aichili_router_image",
    description: "Generate an image via AI Chili Token Router.",
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        model: { type: "string", default: "chili/auto-image" },
        prompt: { type: "string" },
        size: { type: "string", description: "Output size such as '1024x1024'." },
        image_url: { type: "string", description: "Optional reference image URL." },
        rating: { type: "string", enum: ["sfw", "nsfw"] },
      },
    },
  },
  {
    name: "aichili_router_video_generate",
    description: "Submit an async video generation job via AI Chili Token Router.",
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        model: { type: "string", default: "chili/auto-video" },
        prompt: { type: "string" },
        duration: { type: "integer" },
        aspect_ratio: { type: "string" },
        image_url: { type: "string" },
        rating: { type: "string", enum: ["sfw", "nsfw"] },
      },
    },
  },
  {
    name: "aichili_router_video_get",
    description: "Poll status and video URL of a Token Router video generation job.",
    inputSchema: {
      type: "object",
      required: ["video_id"],
      properties: { video_id: { type: "string" } },
    },
  },
  {
    name: "aichili_router_music_generate",
    description: "Submit an async music generation job via AI Chili Token Router.",
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        model: { type: "string", default: "minimax-music-3.0" },
        prompt: { type: "string" },
        lyrics: { type: "string" },
        instrumental: { type: "boolean" },
      },
    },
  },
  {
    name: "aichili_characters_list",
    description: "List the authenticated user's AI Chili Characters.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "aichili_alternatives_list",
    description: "List game-adapted Character Alternatives for a character.",
    inputSchema: {
      type: "object",
      required: ["character_id"],
      properties: {
        character_id: { type: "string" },
        game_slug: { type: "string" },
      },
    },
  },
  {
    name: "aichili_alternatives_require_or_create",
    description: "Ensure a Character has a ready game-adapted Alternative (portrait + 4-dir walk sprite sheet + metadata).",
    inputSchema: {
      type: "object",
      required: ["character_id", "game_slug"],
      properties: {
        character_id: { type: "string" },
        game_slug: { type: "string" },
        role: { type: "string", default: "main" },
        label: { type: "string" },
        nsfw: { type: "boolean", default: false },
        include_walk_sprites: { type: "boolean", default: true },
      },
    },
  },
  {
    name: "aichili_games_list",
    description: "List registered Game Developer Portal apps.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "aichili_studio_credits",
    description: "Check unified AI Chili Red Chili & Green Pepper wallet balance.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "aichili_studio_generations_list",
    description: "List recent AI Chili Video Studio generations.",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "integer", default: 20 } },
    },
  },
  {
    name: "aichili_cinema_feed",
    description: "Browse ChiliCut (SFW) or OnlyChili (NSFW) Cinema video feeds (home, trending, shorts, latest, dramas).",
    inputSchema: {
      type: "object",
      properties: {
        kind: {
          type: "string",
          enum: ["home", "trending", "shorts", "latest", "dramas"],
          default: "trending",
        },
        limit: { type: "integer", default: 20 },
        rating: { type: "string", enum: ["sfw", "nsfw"] },
      },
    },
  },
  {
    name: "aichili_cinema_search",
    description: "Search videos or channels on ChiliCut / OnlyChili Cinema.",
    inputSchema: {
      type: "object",
      required: ["q"],
      properties: {
        q: { type: "string" },
        type: { type: "string", enum: ["videos", "channels"], default: "videos" },
        limit: { type: "integer", default: 20 },
        rating: { type: "string", enum: ["sfw", "nsfw"] },
      },
    },
  },
  {
    name: "aichili_cinema_posts_list",
    description: "List creator posts on ChiliCut / OnlyChili Cinema.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", default: 20 },
        rating: { type: "string", enum: ["sfw", "nsfw"] },
      },
    },
  },
];

export class AiChiliMcpServer {
  constructor(private readonly client: AiChili) {}

  async handleMessage(msg: JsonRpcRequest): Promise<JsonRpcResponse | null> {
    const id = msg.id ?? null;
    if (msg.method === "notifications/initialized") {
      return null;
    }
    try {
      if (msg.method === "initialize") {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2024-11-05",
            capabilities: { tools: {} },
            serverInfo: { name: "aichili-sdk-mcp", version: SDK_VERSION },
          },
        };
      }
      if (msg.method === "ping") {
        return { jsonrpc: "2.0", id, result: {} };
      }
      if (msg.method === "tools/list") {
        return { jsonrpc: "2.0", id, result: { tools: ECOSYSTEM_MCP_TOOLS } };
      }
      if (msg.method === "tools/call") {
        const params = msg.params ?? {};
        const name = String(params.name ?? "");
        const args = (params.arguments ?? {}) as Record<string, unknown>;
        const data = await this.dispatchTool(name, args);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
          },
        };
      }
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${msg.method}` },
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: message }],
        },
      };
    }
  }

  private async dispatchTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    const rating: ContentRating | undefined =
      args.rating === "sfw" || args.rating === "nsfw" ? args.rating : undefined;
    const reqOpts = rating ? { rating } : undefined;

    switch (name) {
      case "aichili_router_models":
        return args.publicOnly
          ? this.client.router.publicModels(reqOpts)
          : this.client.router.models(reqOpts);
      case "aichili_router_chat":
        return this.client.router.chat(
          {
            model: String(args.model ?? "chili/auto"),
            messages: (args.messages as ChatMessage[]) ?? [],
            temperature: typeof args.temperature === "number" ? args.temperature : undefined,
            max_tokens: typeof args.max_tokens === "number" ? args.max_tokens : undefined,
          },
          reqOpts,
        );
      case "aichili_router_image":
        return this.client.router.images.generate(
          {
            model: String(args.model ?? "chili/auto-image"),
            prompt: String(args.prompt ?? ""),
            size: typeof args.size === "string" ? args.size : undefined,
            image_url: typeof args.image_url === "string" ? args.image_url : undefined,
          },
          reqOpts,
        );
      case "aichili_router_video_generate":
        return this.client.router.videos.generate(
          {
            model: String(args.model ?? "chili/auto-video"),
            prompt: String(args.prompt ?? ""),
            duration: typeof args.duration === "number" ? args.duration : undefined,
            aspect_ratio: typeof args.aspect_ratio === "string" ? args.aspect_ratio : undefined,
            image_url: typeof args.image_url === "string" ? args.image_url : undefined,
          },
          reqOpts,
        );
      case "aichili_router_video_get":
        return this.client.router.videos.get(String(args.video_id ?? ""), reqOpts);
      case "aichili_router_music_generate":
        return this.client.router.music.generate(
          {
            model: String(args.model ?? "minimax-music-3.0"),
            prompt: String(args.prompt ?? ""),
            lyrics: typeof args.lyrics === "string" ? args.lyrics : undefined,
            instrumental: Boolean(args.instrumental),
          },
          reqOpts,
        );
      case "aichili_characters_list":
        return this.client.characters.list();
      case "aichili_alternatives_list": {
        const list = await this.client.alternatives.list(String(args.character_id ?? ""), {
          gameSlug: typeof args.game_slug === "string" ? args.game_slug : undefined,
        });
        return list.map((a) => a.toJSON());
      }
      case "aichili_alternatives_require_or_create": {
        const assets = [AssetPresets.portrait({ nsfw: Boolean(args.nsfw) })];
        if (args.include_walk_sprites !== false) {
          assets.push(AssetPresets.walkSpriteSheet4Dir({ nsfw: Boolean(args.nsfw) }));
        }
        const alt = await this.client.alternatives.requireOrCreate(String(args.character_id ?? ""), {
          gameSlug: String(args.game_slug ?? ""),
          role: (args.role as AlternativeRole) ?? "main",
          label: typeof args.label === "string" ? args.label : undefined,
          nsfw: Boolean(args.nsfw),
          assets,
        });
        return alt.toJSON();
      }
      case "aichili_games_list":
        return this.client.games.list();
      case "aichili_studio_credits":
        return this.client.studio.getCredits();
      case "aichili_studio_generations_list":
        return this.client.studio.listGenerations({
          limit: typeof args.limit === "number" ? args.limit : 20,
        });
      case "aichili_cinema_feed": {
        const kind = String(args.kind ?? "trending");
        const params = { limit: typeof args.limit === "number" ? args.limit : 20 };
        if (kind === "home") return this.client.cinema.feed.home(params, reqOpts);
        if (kind === "shorts") return this.client.cinema.feed.shorts(params, reqOpts);
        if (kind === "latest") return this.client.cinema.feed.latest(params, reqOpts);
        if (kind === "dramas") return this.client.cinema.feed.dramas(params, reqOpts);
        return this.client.cinema.feed.trending(params, reqOpts);
      }
      case "aichili_cinema_search": {
        const q = String(args.q ?? "");
        const params = { limit: typeof args.limit === "number" ? args.limit : 20 };
        return args.type === "channels"
          ? this.client.cinema.search.channels(q, params, reqOpts)
          : this.client.cinema.search.videos(q, params, reqOpts);
      }
      case "aichili_cinema_posts_list":
        return this.client.cinema.posts.list(
          { limit: typeof args.limit === "number" ? args.limit : 20 },
          reqOpts,
        );
      default:
        throw new Error(`Unknown MCP tool: ${name}`);
    }
  }
}
