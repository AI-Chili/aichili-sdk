"""Surface 2c: Game Developer Portal management resource (https://game.aichili.ai)."""

from __future__ import annotations

from typing import Any
from urllib.parse import quote

from .http import AsyncHttpTransport


class GamesResource:
    def __init__(self, http: AsyncHttpTransport) -> None:
        self._http = http

    async def register(
        self,
        *,
        slug: str,
        name: str,
        art_style_prompt: str,
        world_context: str = "",
        description: str = "",
        allowed_origins: list[str] | None = None,
        icon_url: str | None = None,
        homepage_url: str | None = None,
        nsfw_allowed: bool = False,
        default_manifest: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        body: dict[str, Any] = {
            "slug": slug,
            "name": name,
            "art_style_prompt": art_style_prompt,
            "world_context": world_context,
            "description": description,
            "allowed_origins": allowed_origins or [],
            "nsfw_allowed": nsfw_allowed,
        }
        if icon_url is not None:
            body["icon_url"] = icon_url
        if homepage_url is not None:
            body["homepage_url"] = homepage_url
        if default_manifest is not None:
            body["default_manifest"] = default_manifest
        return await self._http.request_json("character", "POST", "/v1/games", json_body=body)

    async def list(self) -> list[dict[str, Any]]:
        res = await self._http.request_json("character", "GET", "/v1/games")
        return res if isinstance(res, list) else list(res.get("games", []))

    async def get(self, id_or_slug: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "GET", f"/v1/games/{quote(id_or_slug, safe='')}"
        )

    async def update(self, game_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "PATCH", f"/v1/games/{quote(game_id, safe='')}", json_body=patch
        )

    async def rotate_secret(self, game_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "POST", f"/v1/games/{quote(game_id, safe='')}/rotate-secret", json_body={}
        )

    async def stats(self, game_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "GET", f"/v1/games/{quote(game_id, safe='')}/stats"
        )

    async def archive(self, game_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "DELETE", f"/v1/games/{quote(game_id, safe='')}"
        )
