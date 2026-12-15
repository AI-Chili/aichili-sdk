"""Comprehensive unit and contract tests for aichili-sdk (async, sync, MCP, all 4 surfaces)."""

from __future__ import annotations

import json
from typing import Any

import httpx
import pytest

from aichili_sdk import (
    DEFAULT_USER_AGENT,
    AiChili,
    AiChiliError,
    AssetPresets,
    SyncAiChili,
)
from aichili_sdk.mcp import AiChiliMcpServer


async def test_router_host_selection_and_chgs_delegated_auto_routing() -> None:
    calls: list[dict[str, Any]] = []

    def _handler(req: httpx.Request) -> httpx.Response:
        calls.append(
            {
                "url": str(req.url),
                "method": req.method,
                "auth": req.headers.get("authorization"),
                "ua": req.headers.get("user-agent"),
                "rating": req.headers.get("x-aichili-content-rating"),
                "body": json.loads(req.content) if req.content else None,
            }
        )
        if req.url.path.endswith("/voice/speech"):
            return httpx.Response(200, content=b"ID3mp3", headers={"content-type": "audio/mpeg"})
        if req.url.path.endswith("/music/generations/mus_1"):
            return httpx.Response(200, json={"id": "mus_1", "status": "succeeded", "audio_url": "https://cdn/m.mp3"})
        if req.url.path.endswith("/music/generations"):
            return httpx.Response(200, json={"id": "mus_1", "status": "queued"})
        return httpx.Response(200, json={"choices": [{"message": {"content": "hello"}}]})

    transport = httpx.MockTransport(_handler)
    async with AiChili(api_key="chili_sk_123", rating="sfw", transport=transport) as chili:
        await chili.router.chat(model="chili/auto", messages=[{"role": "user", "content": "hi"}])
        assert calls[0]["url"] == "https://token-api.aichili.ai/v1/chat/completions"
        assert calls[0]["auth"] == "Bearer chili_sk_123"
        assert calls[0]["ua"] == DEFAULT_USER_AGENT

        chili.set_rating("nsfw")
        await chili.router.images.generate(prompt="cyberpunk samurai")
        assert calls[1]["url"] == "https://token-api.aichili.red/v1/images/generations"

    async with AiChili(access_token="chgs_grant_xyz", rating="nsfw", transport=transport) as game:
        await game.router.chat(model="chili/auto", messages=[{"role": "user", "content": "yo"}])
        assert calls[2]["url"] == "https://character.aichili.ai/api/pet/v1/router/chat/completions"
        assert calls[2]["auth"] == "Bearer chgs_grant_xyz"
        assert calls[2]["rating"] == "nsfw"

        audio = await game.router.voice.speak(input="Battle!")
        assert audio == b"ID3mp3"

        song = await game.router.music.generate_and_wait(
            prompt="boss theme", instrumental=True, interval_s=0.001
        )
        assert song["status"] == "succeeded"
        assert calls[4]["body"]["lyrics"] == "[Instrumental]"


async def test_oauth_pkce_alternatives_studio_cinema_and_mcp() -> None:
    calls: list[dict[str, Any]] = []

    def _handler(req: httpx.Request) -> httpx.Response:
        calls.append({"url": str(req.url), "method": req.method})
        p = req.url.path
        if p.endswith("/v1/oauth/token"):
            return httpx.Response(
                200,
                json={
                    "access_token": "chgs_tok_1",
                    "refresh_token": "chgr_tok_1",
                    "token_type": "Bearer",
                    "expires_in": 3600,
                    "scopes": ["characters:read", "alternatives:read", "alternatives:write", "wallet:spend", "router:use"],
                    "game_id": "g1",
                    "game_slug": "pixel-rpg",
                    "owner_id": "u1",
                    "spend_cap_credits": 100,
                    "credits_spent": 0,
                },
            )
        if p.endswith("/alternatives") and req.method == "GET":
            return httpx.Response(200, json={"alternatives": []})
        if p.endswith("/alternatives/quote"):
            return httpx.Response(200, json={"credits_total": 6, "can_afford": True})
        if p.endswith("/alternatives") and req.method == "POST":
            return httpx.Response(
                201,
                json={
                    "alternative": {
                        "id": "alt_9",
                        "character_id": "char_1",
                        "game_slug": "pixel-rpg",
                        "label": "Hero",
                        "role": "main",
                        "status": "ready",
                        "metadata": {"hp": 150, "attack": 25},
                        "assets": [
                            {
                                "id": "as_1",
                                "slot_key": "walk_sheet",
                                "kind": "sprite_sheet",
                                "category": "sprite",
                                "media_url": "https://cdn/walk.png",
                                "metadata": {"atlas": {"format": "aichili-sprite-atlas-v1", "rows": 4}},
                            }
                        ],
                    }
                },
            )
        if p.endswith("/v1/credits"):
            return httpx.Response(200, json={"balance_credits": 420})
        if p.endswith("/v1/feed/trending"):
            return httpx.Response(200, json={"items": [{"id": "vid_1"}]})
        if p.endswith("/v1/posts"):
            return httpx.Response(200, json={"items": [{"id": "post_1"}]})
        if p.endswith("/v1/public/models"):
            return httpx.Response(200, json={"data": [{"id": "chili/auto"}]})
        if p.endswith("/boom"):
            return httpx.Response(
                402, json={"detail": {"code": "game_spend_cap_exceeded", "message": "Cap hit"}}
            )
        return httpx.Response(200, json={})

    transport = httpx.MockTransport(_handler)
    async with AiChili(
        game_slug="pixel-rpg",
        client_id="chg_1",
        client_secret="chgk_1",
        transport=transport,
    ) as chili:
        connect = chili.oauth.build_connect_url(redirect_uri="https://game.example.com/cb")
        assert "client_id=chg_1" in connect["url"]
        assert "router%3Ause" in connect["url"]

        tok = await chili.oauth.exchange_code(
            code="chgc_1",
            code_verifier=connect["code_verifier"],
            redirect_uri="https://game.example.com/cb",
        )
        assert tok["access_token"] == "chgs_tok_1"
        assert chili.http.access_token == "chgs_tok_1"

        alt = await chili.alternatives.require_or_create(
            "char_1",
            {
                "role": "main",
                "assets": [AssetPresets.portrait(), AssetPresets.walk_sprite_sheet_4dir()],
            },
            confirm_quote=lambda q: bool(q["can_afford"]),
        )
        assert alt.id == "alt_9"
        assert alt["metadata"]["hp"] == 150
        assert alt.metadata["attack"] == 25
        assert alt.sprite_atlas("walk_sheet")["format"] == "aichili-sprite-atlas-v1"
        assert alt.media_url("walk_sheet") == "https://cdn/walk.png"

        credits = await chili.studio.get_credits()
        assert credits["balance_credits"] == 420
        assert calls[-1]["url"] == "https://videoapi.aichili.ai/v1/credits"

        await chili.cinema.feed_trending(limit=5)
        assert calls[-1]["url"] == "https://api.chilicut.tv/v1/feed/trending?limit=5"

        await chili.cinema.list_posts(rating="nsfw", limit=3)
        assert calls[-1]["url"] == "https://api.chilicut.red/v1/posts?limit=3"

        with pytest.raises(AiChiliError) as exc_info:
            await chili.http.request_json("character", "GET", "/boom")
        assert exc_info.value.status_code == 402
        assert exc_info.value.code == "game_spend_cap_exceeded"

        mcp = AiChiliMcpServer(chili)
        init_res = await mcp.handle_message({"jsonrpc": "2.0", "id": 1, "method": "initialize"})
        assert init_res["result"]["serverInfo"]["name"] == "aichili-sdk-mcp"
        tools_res = await mcp.handle_message({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
        assert len(tools_res["result"]["tools"]) >= 12
        call_res = await mcp.handle_message(
            {
                "jsonrpc": "2.0",
                "id": 3,
                "method": "tools/call",
                "params": {"name": "aichili_router_models", "arguments": {"publicOnly": True}},
            }
        )
        assert "chili/auto" in call_res["result"]["content"][0]["text"]
        assert len(tools_res["result"]["tools"]) == 15

        # Regression 1: chgs_* client routes public_models() to token-api.aichili.ai, omits chgs_* on Cinema, rejects wallet()
        await chili.router.public_models()
        assert calls[-1]["url"] == "https://token-api.aichili.ai/v1/public/models"
        assert chili.http.resolve_bearer("cinema") is None
        assert chili.http.resolve_bearer("studio") is None
        with pytest.raises(AiChiliError) as console_exc:
            await chili.router.wallet()
        assert console_exc.value.status_code == 403
        assert console_exc.value.code == "user_session_required"

        # Regression 2: Studio get_registry() & Characters multipart uploads
        await chili.studio.get_registry(scope="available")
        assert calls[-1]["url"] == "https://videoapi.aichili.ai/v1/registry?scope=available"

        await chili.characters.upload_reference(data=b"\x89PNG", filename="hero.png", kind="image")
        assert calls[-1]["url"] == "https://character.aichili.ai/api/pet/v1/references/upload"
        await chili.characters.upload_voice(data=b"RIFF", filename="voice.wav")
        assert calls[-1]["url"] == "https://character.aichili.ai/api/pet/v1/voices/upload"

        # Regression 3: Cinema full parity methods & MCP image/video schema alignment
        await chili.cinema.like_video("v1")
        assert calls[-1]["url"] == "https://api.chilicut.tv/v1/videos/v1/like"
        await chili.cinema.history(limit=5)
        assert calls[-1]["url"] == "https://api.chilicut.tv/v1/me/history?limit=5"

        img_tool = next(t for t in tools_res["result"]["tools"] if t["name"] == "aichili_router_image")
        vid_tool = next(t for t in tools_res["result"]["tools"] if t["name"] == "aichili_router_video_generate")
        assert "size" in img_tool["inputSchema"]["properties"]
        assert "resolution" not in vid_tool["inputSchema"]["properties"]

    # End of async test


def test_sync_client_smoke() -> None:
    def _handler(req: httpx.Request) -> httpx.Response:
        if req.url.path.endswith("/v1/feed/trending"):
            return httpx.Response(200, json={"items": [{"id": "vid_1"}]})
        return httpx.Response(200, json={"ok": True})

    with SyncAiChili(api_key="chili_sk_sync", transport=httpx.MockTransport(_handler)) as sync:
        res = sync.cinema.feed_trending(limit=2)
        assert res["items"][0]["id"] == "vid_1"
