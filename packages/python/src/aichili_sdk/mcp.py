"""Unified stdio JSON-RPC 2.0 MCP server for the AI Chili Ecosystem."""

from __future__ import annotations

import asyncio
import json
import os
import sys
from typing import Any

from .client import AiChili
from .http import SDK_VERSION
from .presets import AssetPresets

ECOSYSTEM_MCP_TOOLS: list[dict[str, Any]] = [
    {
        "name": "aichili_router_models",
        "description": "List available AI Chili Token Router models (LLM, image, video, voice, music).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "publicOnly": {"type": "boolean"},
                "rating": {"type": "string", "enum": ["sfw", "nsfw"]},
            },
        },
    },
    {
        "name": "aichili_router_chat",
        "description": "Run an OpenAI-compatible chat completion on AI Chili Token Router.",
        "inputSchema": {
            "type": "object",
            "required": ["messages"],
            "properties": {
                "model": {"type": "string", "default": "chili/auto"},
                "messages": {"type": "array", "items": {"type": "object"}},
                "rating": {"type": "string", "enum": ["sfw", "nsfw"]},
            },
        },
    },
    {
        "name": "aichili_router_image",
        "description": "Generate an image via AI Chili Token Router.",
        "inputSchema": {
            "type": "object",
            "required": ["prompt"],
            "properties": {
                "model": {"type": "string", "default": "chili/auto-image"},
                "prompt": {"type": "string"},
                "size": {"type": "string", "description": "Output size such as '1024x1024'."},
                "image_url": {"type": "string", "description": "Optional reference image URL."},
                "rating": {"type": "string", "enum": ["sfw", "nsfw"]},
            },
        },
    },
    {
        "name": "aichili_router_video_generate",
        "description": "Submit an async video generation job via AI Chili Token Router.",
        "inputSchema": {
            "type": "object",
            "required": ["prompt"],
            "properties": {
                "model": {"type": "string", "default": "chili/auto-video"},
                "prompt": {"type": "string"},
                "duration": {"type": "integer"},
                "aspect_ratio": {"type": "string"},
                "image_url": {"type": "string"},
                "rating": {"type": "string", "enum": ["sfw", "nsfw"]},
            },
        },
    },
    {
        "name": "aichili_router_video_get",
        "description": "Poll status and video URL of a Token Router video generation job.",
        "inputSchema": {
            "type": "object",
            "required": ["video_id"],
            "properties": {"video_id": {"type": "string"}},
        },
    },
    {
        "name": "aichili_router_music_generate",
        "description": "Submit an async music generation job via AI Chili Token Router.",
        "inputSchema": {
            "type": "object",
            "required": ["prompt"],
            "properties": {
                "model": {"type": "string", "default": "minimax-music-3.0"},
                "prompt": {"type": "string"},
                "instrumental": {"type": "boolean"},
            },
        },
    },
    {
        "name": "aichili_characters_list",
        "description": "List the authenticated user's AI Chili Characters.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "aichili_alternatives_list",
        "description": "List game-adapted Character Alternatives for a character.",
        "inputSchema": {
            "type": "object",
            "required": ["character_id"],
            "properties": {
                "character_id": {"type": "string"},
                "game_slug": {"type": "string"},
            },
        },
    },
    {
        "name": "aichili_alternatives_require_or_create",
        "description": "Ensure a Character has a ready game-adapted Alternative (portrait + sprites + metadata).",
        "inputSchema": {
            "type": "object",
            "required": ["character_id", "game_slug"],
            "properties": {
                "character_id": {"type": "string"},
                "game_slug": {"type": "string"},
                "role": {"type": "string", "default": "main"},
                "nsfw": {"type": "boolean", "default": False},
            },
        },
    },
    {
        "name": "aichili_games_list",
        "description": "List registered Game Developer Portal apps.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "aichili_studio_credits",
        "description": "Check unified AI Chili Red Chili & Green Pepper wallet balance.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "aichili_studio_generations_list",
        "description": "List recent AI Chili Video Studio generations.",
        "inputSchema": {
            "type": "object",
            "properties": {"limit": {"type": "integer", "default": 20}},
        },
    },
    {
        "name": "aichili_cinema_feed",
        "description": "Browse ChiliCut (SFW) or OnlyChili (NSFW) Cinema video feeds.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "kind": {
                    "type": "string",
                    "enum": ["home", "trending", "shorts", "latest", "dramas"],
                    "default": "trending",
                },
                "limit": {"type": "integer", "default": 20},
                "rating": {"type": "string", "enum": ["sfw", "nsfw"]},
            },
        },
    },
    {
        "name": "aichili_cinema_search",
        "description": "Search videos or channels on ChiliCut / OnlyChili Cinema.",
        "inputSchema": {
            "type": "object",
            "required": ["q"],
            "properties": {
                "q": {"type": "string"},
                "type": {"type": "string", "enum": ["videos", "channels"], "default": "videos"},
                "rating": {"type": "string", "enum": ["sfw", "nsfw"]},
            },
        },
    },
    {
        "name": "aichili_cinema_posts_list",
        "description": "List creator posts on ChiliCut / OnlyChili Cinema.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "limit": {"type": "integer", "default": 20},
                "rating": {"type": "string", "enum": ["sfw", "nsfw"]},
            },
        },
    },
]


class AiChiliMcpServer:
    def __init__(self, client: AiChili) -> None:
        self._client = client

    async def handle_message(self, msg: dict[str, Any]) -> dict[str, Any] | None:
        method = str(msg.get("method", ""))
        req_id = msg.get("id")
        if method == "notifications/initialized":
            return None
        try:
            if method == "initialize":
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "protocolVersion": "2024-11-05",
                        "capabilities": {"tools": {}},
                        "serverInfo": {"name": "aichili-sdk-mcp", "version": SDK_VERSION},
                    },
                }
            if method == "ping":
                return {"jsonrpc": "2.0", "id": req_id, "result": {}}
            if method == "tools/list":
                return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": ECOSYSTEM_MCP_TOOLS}}
            if method == "tools/call":
                params = msg.get("params") or {}
                data = await self._dispatch(str(params.get("name", "")), dict(params.get("arguments") or {}))
                return {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {"content": [{"type": "text", "text": json.dumps(data, indent=2)}]},
                }
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "error": {"code": -32601, "message": f"Method not found: {method}"},
            }
        except Exception as exc:  # noqa: BLE001
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {"isError": True, "content": [{"type": "text", "text": str(exc)}]},
            }

    async def _dispatch(self, name: str, args: dict[str, Any]) -> Any:
        rating = args.get("rating") if args.get("rating") in {"sfw", "nsfw"} else None
        if name == "aichili_router_models":
            if args.get("publicOnly"):
                return await self._client.router.public_models(rating=rating)
            return await self._client.router.models(rating=rating)
        if name == "aichili_router_chat":
            return await self._client.router.chat(
                model=str(args.get("model") or "chili/auto"),
                messages=list(args.get("messages") or []),
                rating=rating,
            )
        if name == "aichili_router_image":
            extra = {k: v for k, v in args.items() if k in {"size", "image_url"} and v is not None}
            return await self._client.router.images.generate(
                model=str(args.get("model") or "chili/auto-image"),
                prompt=str(args.get("prompt") or ""),
                rating=rating,
                **extra,
            )
        if name == "aichili_router_video_generate":
            extra = {
                k: v
                for k, v in args.items()
                if k in {"duration", "aspect_ratio", "image_url"} and v is not None
            }
            return await self._client.router.videos.generate(
                model=str(args.get("model") or "chili/auto-video"),
                prompt=str(args.get("prompt") or ""),
                rating=rating,
                **extra,
            )
        if name == "aichili_router_video_get":
            return await self._client.router.videos.get(str(args["video_id"]), rating=rating)
        if name == "aichili_router_music_generate":
            return await self._client.router.music.generate(
                model=str(args.get("model") or "minimax-music-3.0"),
                prompt=str(args.get("prompt") or ""),
                instrumental=bool(args.get("instrumental", False)),
            )
        if name == "aichili_characters_list":
            return await self._client.characters.list()
        if name == "aichili_alternatives_list":
            return await self._client.alternatives.list(
                str(args["character_id"]), game_slug=args.get("game_slug")
            )
        if name == "aichili_alternatives_require_or_create":
            nsfw = bool(args.get("nsfw", False))
            return await self._client.alternatives.require_or_create(
                str(args["character_id"]),
                {
                    "game_slug": str(args["game_slug"]),
                    "role": str(args.get("role") or "main"),
                    "nsfw": nsfw,
                    "assets": [
                        AssetPresets.portrait(nsfw=nsfw),
                        AssetPresets.walk_sprite_sheet_4dir(nsfw=nsfw),
                    ],
                },
            )
        if name == "aichili_games_list":
            return await self._client.games.list()
        if name == "aichili_studio_credits":
            return await self._client.studio.get_credits()
        if name == "aichili_studio_generations_list":
            return await self._client.studio.list_generations(
                limit=int(args.get("limit") or 20)
            )
        if name == "aichili_cinema_feed":
            kind = str(args.get("kind") or "trending")
            limit = int(args.get("limit") or 20)
            fn_map = {
                "home": self._client.cinema.feed_home,
                "trending": self._client.cinema.feed_trending,
                "shorts": self._client.cinema.feed_shorts,
                "latest": self._client.cinema.feed_latest,
                "dramas": self._client.cinema.feed_dramas,
            }
            return await fn_map.get(kind, self._client.cinema.feed_trending)(
                rating=rating, limit=limit
            )
        if name == "aichili_cinema_search":
            q = str(args["q"])
            if args.get("type") == "channels":
                return await self._client.cinema.search_channels(q, rating=rating)
            return await self._client.cinema.search_videos(q, rating=rating)
        if name == "aichili_cinema_posts_list":
            return await self._client.cinema.list_posts(
                rating=rating, limit=int(args.get("limit") or 20)
            )
        raise ValueError(f"Unknown MCP tool: {name}")


async def _serve_stdio() -> None:
    rating = "nsfw" if os.environ.get("AICHILI_RATING", "sfw").lower() == "nsfw" else "sfw"
    async with AiChili(
        api_key=os.environ.get("AICHILI_API_KEY"),
        access_token=os.environ.get("AICHILI_ACCESS_TOKEN"),
        rating=rating,
        game_slug=os.environ.get("AICHILI_GAME_SLUG"),
        client_id=os.environ.get("AICHILI_CLIENT_ID"),
        client_secret=os.environ.get("AICHILI_CLIENT_SECRET"),
        router_base_url=os.environ.get("AICHILI_ROUTER_BASE_URL"),
        character_api_base_url=os.environ.get("AICHILI_CHARACTER_API_URL"),
        studio_base_url=os.environ.get("AICHILI_STUDIO_BASE_URL"),
        cinema_base_url=os.environ.get("AICHILI_CINEMA_BASE_URL"),
    ) as client:
        server = AiChiliMcpServer(client)
        for line in sys.stdin:
            stripped = line.strip()
            if not stripped:
                continue
            try:
                req = json.loads(stripped)
                res = await server.handle_message(req)
                if res is not None:
                    sys.stdout.write(json.dumps(res) + "\n")
                    sys.stdout.flush()
            except Exception as exc:  # noqa: BLE001
                sys.stdout.write(
                    json.dumps(
                        {
                            "jsonrpc": "2.0",
                            "id": None,
                            "error": {"code": -32700, "message": str(exc)},
                        }
                    )
                    + "\n"
                )
                sys.stdout.flush()


def main() -> None:
    asyncio.run(_serve_stdio())
