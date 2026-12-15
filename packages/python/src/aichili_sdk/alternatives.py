"""Surface 2b: Game-adapted Character Alternatives resource."""

from __future__ import annotations

import asyncio
import inspect
import time
from collections.abc import Callable
from typing import Any
from urllib.parse import quote

from .http import AsyncHttpTransport
from .presets import WrappedAlternative


class AlternativesResource:
    def __init__(self, http: AsyncHttpTransport) -> None:
        self._http = http

    def _normalize_spec(self, spec: dict[str, Any]) -> dict[str, Any]:
        body = dict(spec)
        game_slug = body.get("game_slug") or self._http.game_slug
        if not game_slug:
            raise ValueError("game_slug is required (pass in AiChili(...) or spec)")
        body["game_slug"] = game_slug
        body.setdefault("role", "main")
        body.setdefault("nsfw", False)
        return body

    async def list(
        self, character_id: str, *, game_slug: str | None = None
    ) -> list[WrappedAlternative]:
        slug = game_slug or self._http.game_slug
        res = await self._http.request_json(
            "character",
            "GET",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives",
            params={"game_slug": slug} if slug else None,
        )
        items = res if isinstance(res, list) else res.get("alternatives", [])
        return [WrappedAlternative(a) for a in items]

    async def quote(self, character_id: str, spec: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json(
            "character",
            "POST",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives/quote",
            json_body=self._normalize_spec(spec),
        )

    async def create(
        self,
        character_id: str,
        spec: dict[str, Any],
        *,
        idempotency_key: str | None = None,
    ) -> WrappedAlternative:
        res = await self._http.request_json(
            "character",
            "POST",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives",
            json_body=self._normalize_spec(spec),
            idempotency_key=idempotency_key,
        )
        return WrappedAlternative(res.get("alternative", res))

    async def get(
        self, character_id: str, alternative_id: str, *, sync: bool = False
    ) -> WrappedAlternative:
        res = await self._http.request_json(
            "character",
            "GET",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives/{quote(alternative_id, safe='')}",
            params={"sync": "true"} if sync else None,
        )
        return WrappedAlternative(res)

    async def wait_for(
        self,
        character_id: str,
        alternative_id: str,
        *,
        interval_s: float = 2.5,
        timeout_s: float = 300.0,
        on_update: Callable[[WrappedAlternative], Any] | None = None,
    ) -> WrappedAlternative:
        deadline = time.monotonic() + timeout_s
        while True:
            alt = await self.get(character_id, alternative_id, sync=True)
            if on_update:
                on_update(alt)
            if alt.status in {"ready", "partial", "failed"}:
                return alt
            if time.monotonic() >= deadline:
                raise TimeoutError(f"Timed out waiting for Alternative {alternative_id}")
            await asyncio.sleep(interval_s)

    async def create_and_wait(
        self,
        character_id: str,
        spec: dict[str, Any],
        *,
        interval_s: float = 2.5,
        timeout_s: float = 300.0,
        idempotency_key: str | None = None,
        on_update: Callable[[WrappedAlternative], Any] | None = None,
    ) -> WrappedAlternative:
        alt = await self.create(character_id, spec, idempotency_key=idempotency_key)
        if alt.status in {"ready", "partial", "failed"}:
            return alt
        return await self.wait_for(
            character_id, alt.id, interval_s=interval_s, timeout_s=timeout_s, on_update=on_update
        )

    async def require_or_create(
        self,
        character_id: str,
        spec: dict[str, Any],
        *,
        confirm_quote: Callable[[dict[str, Any]], Any] | None = None,
        force_create: bool = False,
        interval_s: float = 2.5,
        timeout_s: float = 300.0,
        idempotency_key: str | None = None,
        on_update: Callable[[WrappedAlternative], Any] | None = None,
    ) -> WrappedAlternative:
        game_slug = spec.get("game_slug") or self._http.game_slug
        if not force_create:
            existing = await self.list(character_id, game_slug=game_slug)
            for alt in existing:
                if alt.status != "ready":
                    continue
                if spec.get("role") and alt.role != spec["role"]:
                    continue
                if spec.get("label") and alt.label != spec["label"]:
                    continue
                return alt
        if confirm_quote is not None:
            q = await self.quote(character_id, spec)
            approved = confirm_quote(q)
            if inspect.isawaitable(approved):
                approved = await approved
            if not approved:
                raise RuntimeError("Alternative creation declined by confirm_quote callback")
        return await self.create_and_wait(
            character_id,
            spec,
            interval_s=interval_s,
            timeout_s=timeout_s,
            idempotency_key=idempotency_key,
            on_update=on_update,
        )

    async def quote_append(
        self,
        character_id: str,
        alternative_id: str,
        *,
        assets: list[dict[str, Any]] | None = None,
        metadata_patch: dict[str, Any] | None = None,
        nsfw: bool | None = None,
    ) -> dict[str, Any]:
        body: dict[str, Any] = {"assets": assets or []}
        if metadata_patch is not None:
            body["metadata_patch"] = metadata_patch
        if nsfw is not None:
            body["nsfw"] = nsfw
        return await self._http.request_json(
            "character",
            "POST",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives/{quote(alternative_id, safe='')}/assets/quote",
            json_body=body,
        )

    async def append(
        self,
        character_id: str,
        alternative_id: str,
        *,
        assets: list[dict[str, Any]] | None = None,
        metadata_patch: dict[str, Any] | None = None,
        nsfw: bool | None = None,
    ) -> WrappedAlternative:
        body: dict[str, Any] = {"assets": assets or []}
        if metadata_patch is not None:
            body["metadata_patch"] = metadata_patch
        if nsfw is not None:
            body["nsfw"] = nsfw
        res = await self._http.request_json(
            "character",
            "POST",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives/{quote(alternative_id, safe='')}/assets",
            json_body=body,
        )
        return WrappedAlternative(res.get("alternative", res))

    async def append_and_wait(
        self,
        character_id: str,
        alternative_id: str,
        *,
        assets: list[dict[str, Any]] | None = None,
        metadata_patch: dict[str, Any] | None = None,
        nsfw: bool | None = None,
        interval_s: float = 2.5,
        timeout_s: float = 300.0,
    ) -> WrappedAlternative:
        alt = await self.append(
            character_id,
            alternative_id,
            assets=assets,
            metadata_patch=metadata_patch,
            nsfw=nsfw,
        )
        if alt.status in {"ready", "partial", "failed"}:
            return alt
        return await self.wait_for(
            character_id, alternative_id, interval_s=interval_s, timeout_s=timeout_s
        )

    async def patch_metadata(
        self,
        character_id: str,
        alternative_id: str,
        *,
        label: str | None = None,
        role: str | None = None,
        metadata_patch: dict[str, Any] | None = None,
        metadata_replace: dict[str, Any] | None = None,
    ) -> WrappedAlternative:
        body: dict[str, Any] = {}
        if label is not None:
            body["label"] = label
        if role is not None:
            body["role"] = role
        if metadata_patch is not None:
            body["metadata_patch"] = metadata_patch
        if metadata_replace is not None:
            body["metadata_replace"] = metadata_replace
        res = await self._http.request_json(
            "character",
            "PATCH",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives/{quote(alternative_id, safe='')}",
            json_body=body,
        )
        return WrappedAlternative(res)

    async def retry_asset(
        self, character_id: str, alternative_id: str, asset_id: str
    ) -> WrappedAlternative:
        res = await self._http.request_json(
            "character",
            "POST",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives/{quote(alternative_id, safe='')}/assets/{quote(asset_id, safe='')}/retry",
            json_body={},
        )
        return WrappedAlternative(res.get("alternative", res))

    async def delete_asset(
        self, character_id: str, alternative_id: str, asset_id: str
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "character",
            "DELETE",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives/{quote(alternative_id, safe='')}/assets/{quote(asset_id, safe='')}",
        )

    async def delete(self, character_id: str, alternative_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character",
            "DELETE",
            f"/v1/characters/{quote(character_id, safe='')}/alternatives/{quote(alternative_id, safe='')}",
        )
