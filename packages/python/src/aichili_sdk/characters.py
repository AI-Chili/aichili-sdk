"""Surface 2a: AI Chili Characters, Outfits, Dialogue, Rooms, Director & Scrapbook."""

from __future__ import annotations

from typing import Any
from urllib.parse import quote

from .http import AsyncHttpTransport


class CharactersResource:
    def __init__(self, http: AsyncHttpTransport) -> None:
        self._http = http

    async def session_init(self) -> dict[str, Any]:
        return await self._http.request_json("character", "POST", "/v1/session", json_body={})

    async def get_profile(self) -> dict[str, Any]:
        return await self._http.request_json("character", "GET", "/v1/account/profile")

    async def update_profile(self, patch: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json("character", "PATCH", "/v1/account/profile", json_body=patch)

    async def get_wallet(self) -> dict[str, Any]:
        return await self._http.request_json("character", "GET", "/v1/wallet")

    async def list(self) -> list[dict[str, Any]]:
        res = await self._http.request_json("character", "GET", "/v1/characters")
        return res if isinstance(res, list) else list(res.get("characters", []))

    async def create(self, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json("character", "POST", "/v1/characters", json_body=body)

    async def get(self, character_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "GET", f"/v1/characters/{quote(character_id, safe='')}"
        )

    async def update(self, character_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "PATCH", f"/v1/characters/{quote(character_id, safe='')}", json_body=patch
        )

    async def delete(self, character_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "DELETE", f"/v1/characters/{quote(character_id, safe='')}"
        )

    async def list_starters(self) -> dict[str, Any]:
        return await self._http.request_json("character", "GET", "/v1/templates/starters")

    async def adopt_starter(self, slug: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "POST", f"/v1/templates/starters/{quote(slug, safe='')}/adopt", json_body={}
        )

    async def discover(self) -> dict[str, Any]:
        return await self._http.request_json("character", "GET", "/v1/discover/characters")

    async def list_outfits(self, character_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "GET", f"/v1/characters/{quote(character_id, safe='')}/outfits"
        )

    async def create_outfit(self, character_id: str, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "POST", f"/v1/characters/{quote(character_id, safe='')}/outfits", json_body=body
        )

    async def equip_outfit(self, character_id: str, outfit_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character",
            "POST",
            f"/v1/characters/{quote(character_id, safe='')}/outfits/{quote(outfit_id, safe='')}/equip",
            json_body={},
        )

    async def chat(self, character_id: str, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "POST", f"/v1/characters/{quote(character_id, safe='')}/chat", json_body=body
        )

    async def speak(self, character_id: str, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "POST", f"/v1/characters/{quote(character_id, safe='')}/speak", json_body=body
        )

    async def tts(self, character_id: str, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "POST", f"/v1/characters/{quote(character_id, safe='')}/tts", json_body=body
        )

    async def upload_reference(
        self,
        *,
        data: bytes,
        filename: str = "reference.png",
        content_type: str | None = None,
        kind: str | None = None,
    ) -> dict[str, Any]:
        ctype = content_type or ("video/mp4" if kind == "video" else "image/png")
        form_data: dict[str, Any] = {"filename": filename}
        if kind is not None:
            form_data["kind"] = kind
        return await self._http.request_json(
            "character",
            "POST",
            "/v1/references/upload",
            data=form_data,
            files={"file": (filename, data, ctype)},
        )

    async def upload_voice(
        self,
        *,
        data: bytes,
        filename: str = "voice.wav",
        content_type: str = "audio/wav",
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "character",
            "POST",
            "/v1/voices/upload",
            data={"filename": filename},
            files={"file": (filename, data, content_type)},
        )

    async def list_rooms(self) -> dict[str, Any]:
        return await self._http.request_json("character", "GET", "/v1/rooms")

    async def create_room(self, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json("character", "POST", "/v1/rooms", json_body=body)

    async def room_turn(self, room_id: str, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "POST", f"/v1/rooms/{quote(room_id, safe='')}/turns", json_body=body
        )

    async def director_quote(self, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json("character", "POST", "/v1/director/quote", json_body=body)

    async def director_render(self, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json("character", "POST", "/v1/director/render", json_body=body)

    async def list_scrapbook(self) -> dict[str, Any]:
        return await self._http.request_json("character", "GET", "/v1/scrapbook")

    async def publish_scrapbook_to_cinema(
        self, scrapbook_id: str, body: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "character",
            "POST",
            f"/v1/scrapbook/{quote(scrapbook_id, safe='')}/publish-onlychili",
            json_body=body or {},
        )
