"""Surface 1: AI Chili Token Router resource (LLM, image, video, voice, music)."""

from __future__ import annotations

import asyncio
import time
from collections.abc import Callable
from typing import Any
from urllib.parse import quote

from .http import AiChiliError, AsyncHttpTransport, ContentRating


class _RouterImages:
    def __init__(self, parent: TokenRouterResource) -> None:
        self._p = parent

    async def generate(
        self,
        *,
        prompt: str,
        model: str = "chili/auto-image",
        rating: ContentRating | None = None,
        idempotency_key: str | None = None,
        **extra: Any,
    ) -> dict[str, Any]:
        return await self._p._http.request_json(
            "router",
            "POST",
            self._p._path("/v1/images/generations"),
            json_body={"model": model, "prompt": prompt, **extra},
            rating=rating,
            idempotency_key=idempotency_key,
        )


class _RouterVoice:
    def __init__(self, parent: TokenRouterResource) -> None:
        self._p = parent

    async def speak(
        self,
        *,
        input: str,
        model: str = "speech-2.8-turbo",
        voice: str | None = None,
        rating: ContentRating | None = None,
        **extra: Any,
    ) -> bytes:
        body: dict[str, Any] = {"model": model, "input": input, **extra}
        if voice is not None:
            body["voice"] = voice
        return await self._p._http.request_bytes(
            "router",
            "POST",
            self._p._path("/v1/voice/speech"),
            json_body=body,
            rating=rating,
        )


class _RouterVideos:
    def __init__(self, parent: TokenRouterResource) -> None:
        self._p = parent

    async def generate(
        self,
        *,
        prompt: str,
        model: str = "chili/auto-video",
        rating: ContentRating | None = None,
        idempotency_key: str | None = None,
        **extra: Any,
    ) -> dict[str, Any]:
        return await self._p._http.request_json(
            "router",
            "POST",
            self._p._path("/v1/videos/generations"),
            json_body={"model": model, "prompt": prompt, **extra},
            rating=rating,
            idempotency_key=idempotency_key,
        )

    async def get(
        self, video_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._p._http.request_json(
            "router",
            "GET",
            self._p._path(f"/v1/videos/{quote(video_id, safe='')}"),
            rating=rating,
        )

    async def wait(
        self,
        video_id: str,
        *,
        interval_s: float = 3.0,
        timeout_s: float = 600.0,
        rating: ContentRating | None = None,
        on_update: Callable[[dict[str, Any]], Any] | None = None,
    ) -> dict[str, Any]:
        deadline = time.monotonic() + timeout_s
        while True:
            snap = await self.get(video_id, rating=rating)
            if on_update:
                on_update(snap)
            if str(snap.get("status", "")).lower() in {"succeeded", "completed", "failed", "cancelled"}:
                return snap
            if time.monotonic() >= deadline:
                raise TimeoutError(f"Timed out waiting for video generation {video_id}")
            await asyncio.sleep(interval_s)

    async def generate_and_wait(
        self,
        *,
        prompt: str,
        model: str = "chili/auto-video",
        interval_s: float = 3.0,
        timeout_s: float = 600.0,
        rating: ContentRating | None = None,
        idempotency_key: str | None = None,
        on_update: Callable[[dict[str, Any]], Any] | None = None,
        **extra: Any,
    ) -> dict[str, Any]:
        created = await self.generate(
            prompt=prompt,
            model=model,
            rating=rating,
            idempotency_key=idempotency_key,
            **extra,
        )
        vid = str(created.get("id", ""))
        if not vid or str(created.get("status", "")).lower() in {"succeeded", "completed", "failed"}:
            return created
        return await self.wait(
            vid, interval_s=interval_s, timeout_s=timeout_s, rating=rating, on_update=on_update
        )


class _RouterMusic:
    def __init__(self, parent: TokenRouterResource) -> None:
        self._p = parent

    async def generate(
        self,
        *,
        prompt: str,
        model: str = "minimax-music-3.0",
        lyrics: str | None = None,
        instrumental: bool = False,
        rating: ContentRating | None = None,
        idempotency_key: str | None = None,
        **extra: Any,
    ) -> dict[str, Any]:
        body: dict[str, Any] = {"model": model, "prompt": prompt, **extra}
        if lyrics is not None:
            body["lyrics"] = lyrics
        elif instrumental:
            body["lyrics"] = "[Instrumental]"
        return await self._p._http.request_json(
            "router",
            "POST",
            self._p._path("/v1/music/generations"),
            json_body=body,
            rating=rating,
            idempotency_key=idempotency_key,
        )

    async def get(
        self, music_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._p._http.request_json(
            "router",
            "GET",
            self._p._path(f"/v1/music/generations/{quote(music_id, safe='')}"),
            rating=rating,
        )

    async def wait(
        self,
        music_id: str,
        *,
        interval_s: float = 3.0,
        timeout_s: float = 300.0,
        rating: ContentRating | None = None,
        on_update: Callable[[dict[str, Any]], Any] | None = None,
    ) -> dict[str, Any]:
        deadline = time.monotonic() + timeout_s
        while True:
            snap = await self.get(music_id, rating=rating)
            if on_update:
                on_update(snap)
            if str(snap.get("status", "")).lower() in {"succeeded", "completed", "failed", "cancelled"}:
                return snap
            if time.monotonic() >= deadline:
                raise TimeoutError(f"Timed out waiting for music generation {music_id}")
            await asyncio.sleep(interval_s)

    async def generate_and_wait(
        self,
        *,
        prompt: str,
        model: str = "minimax-music-3.0",
        lyrics: str | None = None,
        instrumental: bool = False,
        interval_s: float = 3.0,
        timeout_s: float = 300.0,
        rating: ContentRating | None = None,
        idempotency_key: str | None = None,
        on_update: Callable[[dict[str, Any]], Any] | None = None,
        **extra: Any,
    ) -> dict[str, Any]:
        created = await self.generate(
            prompt=prompt,
            model=model,
            lyrics=lyrics,
            instrumental=instrumental,
            rating=rating,
            idempotency_key=idempotency_key,
            **extra,
        )
        mid = str(created.get("id", ""))
        if not mid or str(created.get("status", "")).lower() in {"succeeded", "completed", "failed"}:
            return created
        return await self.wait(
            mid, interval_s=interval_s, timeout_s=timeout_s, rating=rating, on_update=on_update
        )


class TokenRouterResource:
    def __init__(self, http: AsyncHttpTransport) -> None:
        self._http = http
        self.images = _RouterImages(self)
        self.voice = _RouterVoice(self)
        self.videos = _RouterVideos(self)
        self.music = _RouterMusic(self)

    def _path(self, direct_path: str) -> str:
        if self._http.is_delegated_game_grant() and not self._http.router_base_url:
            return direct_path.replace("/v1/", "/v1/router/", 1)
        return direct_path

    async def hello(self, *, rating: ContentRating | None = None) -> dict[str, Any]:
        return await self._http.request_json("router", "GET", "/api/hello", auth=False, rating=rating)

    async def public_models(self, *, rating: ContentRating | None = None) -> dict[str, Any]:
        return await self._http.request_json(
            "router", "GET", "/v1/public/models", auth=False, rating=rating
        )

    async def models(self, *, rating: ContentRating | None = None) -> dict[str, Any]:
        return await self._http.request_json(
            "router", "GET", self._path("/v1/models"), rating=rating
        )

    async def chat(
        self,
        *,
        model: str,
        messages: list[dict[str, Any]],
        rating: ContentRating | None = None,
        **extra: Any,
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "router",
            "POST",
            self._path("/v1/chat/completions"),
            json_body={"model": model, "messages": messages, **extra},
            rating=rating,
        )

    async def responses(
        self,
        *,
        model: str,
        input: str | list[dict[str, Any]],
        rating: ContentRating | None = None,
        **extra: Any,
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "router",
            "POST",
            self._path("/v1/responses"),
            json_body={"model": model, "input": input, **extra},
            rating=rating,
        )

    async def messages(
        self,
        *,
        model: str,
        max_tokens: int,
        messages: list[dict[str, Any]],
        rating: ContentRating | None = None,
        **extra: Any,
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "router",
            "POST",
            self._path("/v1/messages"),
            json_body={"model": model, "max_tokens": max_tokens, "messages": messages, **extra},
            rating=rating,
        )

    async def count_tokens(
        self,
        *,
        model: str,
        messages: list[dict[str, Any]],
        rating: ContentRating | None = None,
        **extra: Any,
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "router",
            "POST",
            self._path("/v1/messages/count_tokens"),
            json_body={"model": model, "messages": messages, **extra},
            rating=rating,
        )

    async def get_receipt(
        self, generation_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "router",
            "GET",
            self._path(f"/v1/generation/{quote(generation_id, safe='')}"),
            rating=rating,
        )

    def _assert_not_delegated_console(self, path: str) -> None:
        if self._http.is_delegated_game_grant() and not self._http.router_base_url:
            raise AiChiliError(
                403,
                "user_session_required",
                "Token Router console endpoints require a user Supabase JWT (eyJ...), not a delegated chgs_* game grant.",
                url=path,
            )

    # Console endpoints (user Supabase session JWT)
    async def wallet(self) -> dict[str, Any]:
        self._assert_not_delegated_console("/v1/router/wallet")
        return await self._http.request_json(
            "router", "GET", "/v1/router/wallet", direct_router=True
        )

    async def list_keys(self) -> dict[str, Any]:
        self._assert_not_delegated_console("/v1/router/keys")
        return await self._http.request_json(
            "router", "GET", "/v1/router/keys", direct_router=True
        )

    async def create_key(self, body: dict[str, Any]) -> dict[str, Any]:
        self._assert_not_delegated_console("/v1/router/keys")
        return await self._http.request_json(
            "router", "POST", "/v1/router/keys", json_body=body, direct_router=True
        )

    async def update_key(self, key_id: str, body: dict[str, Any]) -> dict[str, Any]:
        p = f"/v1/router/keys/{quote(key_id, safe='')}"
        self._assert_not_delegated_console(p)
        return await self._http.request_json(
            "router", "PATCH", p, json_body=body, direct_router=True
        )

    async def delete_key(self, key_id: str) -> dict[str, Any]:
        p = f"/v1/router/keys/{quote(key_id, safe='')}"
        self._assert_not_delegated_console(p)
        return await self._http.request_json("router", "DELETE", p, direct_router=True)

    async def list_sub_keys(self) -> dict[str, Any]:
        self._assert_not_delegated_console("/v1/router/sub-keys")
        return await self._http.request_json(
            "router", "GET", "/v1/router/sub-keys", direct_router=True
        )

    async def create_sub_key(self, body: dict[str, Any]) -> dict[str, Any]:
        self._assert_not_delegated_console("/v1/router/sub-keys")
        return await self._http.request_json(
            "router", "POST", "/v1/router/sub-keys", json_body=body, direct_router=True
        )

    async def delete_sub_key(self, key_id: str) -> dict[str, Any]:
        p = f"/v1/router/sub-keys/{quote(key_id, safe='')}"
        self._assert_not_delegated_console(p)
        return await self._http.request_json("router", "DELETE", p, direct_router=True)

    async def list_presets(self) -> dict[str, Any]:
        self._assert_not_delegated_console("/v1/router/presets")
        return await self._http.request_json(
            "router", "GET", "/v1/router/presets", direct_router=True
        )

    async def upsert_preset(self, body: dict[str, Any]) -> dict[str, Any]:
        self._assert_not_delegated_console("/v1/router/presets")
        return await self._http.request_json(
            "router", "PUT", "/v1/router/presets", json_body=body, direct_router=True
        )

    async def delete_preset(self, slug: str) -> dict[str, Any]:
        p = f"/v1/router/presets/{quote(slug, safe='')}"
        self._assert_not_delegated_console(p)
        return await self._http.request_json("router", "DELETE", p, direct_router=True)

    async def activity(self, **params: Any) -> dict[str, Any]:
        self._assert_not_delegated_console("/v1/router/activity")
        return await self._http.request_json(
            "router", "GET", "/v1/router/activity", params=params, direct_router=True
        )

    async def usage_csv(self, **params: Any) -> str:
        self._assert_not_delegated_console("/v1/router/usage.csv")
        return await self._http.request_text(
            "router", "GET", "/v1/router/usage.csv", params=params, direct_router=True
        )

    async def confirm_age(self) -> dict[str, Any]:
        self._assert_not_delegated_console("/v1/router/age-confirmation")
        return await self._http.request_json(
            "router", "POST", "/v1/router/age-confirmation", json_body={}, direct_router=True
        )
