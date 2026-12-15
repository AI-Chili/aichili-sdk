"""Surface 3: AI Chili Video Studio & Unified Wallet resource."""

from __future__ import annotations

import asyncio
import time
from collections.abc import Callable
from typing import Any
from urllib.parse import quote

from .http import AsyncHttpTransport


class StudioResource:
    def __init__(self, http: AsyncHttpTransport) -> None:
        self._http = http

    async def get_credits(self) -> dict[str, Any]:
        return await self._http.request_json("studio", "GET", "/v1/credits")

    async def get_ledger(
        self, *, limit: int | None = None, cursor: str | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "studio", "GET", "/v1/credits/ledger", params={"limit": limit, "cursor": cursor}
        )

    async def get_me(self) -> dict[str, Any]:
        return await self._http.request_json("studio", "GET", "/v1/me")

    async def confirm_age(self) -> dict[str, Any]:
        return await self._http.request_json("studio", "POST", "/v1/me/age-confirmation", json_body={})

    async def confirm_likeness(self) -> dict[str, Any]:
        return await self._http.request_json(
            "studio", "POST", "/v1/me/likeness-confirmation", json_body={}
        )

    async def get_registry(self, *, scope: str = "available") -> dict[str, Any]:
        return await self._http.request_json("studio", "GET", "/v1/registry", params={"scope": scope})

    async def plan_generation(self, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json("studio", "POST", "/v1/generations/plan", json_body=body)

    async def create_generation(
        self, body: dict[str, Any], *, idempotency_key: str | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "studio", "POST", "/v1/generations", json_body=body, idempotency_key=idempotency_key
        )

    async def list_generations(
        self, *, limit: int | None = None, cursor: str | None = None, status: str | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "studio",
            "GET",
            "/v1/generations",
            params={"limit": limit, "cursor": cursor, "status": status},
        )

    async def get_generation(self, job_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "studio", "GET", f"/v1/generations/{quote(job_id, safe='')}"
        )

    async def cancel_generation(self, job_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "studio", "POST", f"/v1/generations/{quote(job_id, safe='')}/cancel", json_body={}
        )

    async def wait_for_generation(
        self,
        job_id: str,
        *,
        interval_s: float = 3.0,
        timeout_s: float = 900.0,
        on_update: Callable[[dict[str, Any]], Any] | None = None,
    ) -> dict[str, Any]:
        deadline = time.monotonic() + timeout_s
        while True:
            snap = await self.get_generation(job_id)
            if on_update:
                on_update(snap)
            if str(snap.get("status", "")).lower() in {"succeeded", "failed", "cancelled", "blocked"}:
                return snap
            if time.monotonic() >= deadline:
                raise TimeoutError(f"Timed out waiting for Studio generation {job_id}")
            await asyncio.sleep(interval_s)

    async def presign_upload(self, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json("studio", "POST", "/v1/uploads/presign", json_body=body)

    async def complete_upload(
        self, asset_id: str, body: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "studio",
            "POST",
            f"/v1/uploads/{quote(asset_id, safe='')}/complete",
            json_body=body or {},
        )

    async def list_assets(
        self, *, limit: int | None = None, cursor: str | None = None, kind: str | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "studio", "GET", "/v1/assets", params={"limit": limit, "cursor": cursor, "kind": kind}
        )

    async def delete_asset(self, asset_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "studio", "DELETE", f"/v1/assets/{quote(asset_id, safe='')}"
        )

    async def list_api_keys(self) -> dict[str, Any]:
        return await self._http.request_json("studio", "GET", "/v1/me/api-keys")

    async def create_api_key(self, body: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json("studio", "POST", "/v1/me/api-keys", json_body=body)

    async def delete_api_key(self, key_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "studio", "DELETE", f"/v1/me/api-keys/{quote(key_id, safe='')}"
        )
