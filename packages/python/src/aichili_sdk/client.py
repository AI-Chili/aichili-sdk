"""Unified Async (AiChili) and Sync (SyncAiChili) Ecosystem SDK clients."""

from __future__ import annotations

import asyncio
import inspect
from typing import Any

import httpx

from .alternatives import AlternativesResource
from .characters import CharactersResource
from .cinema import CinemaResource
from .games import GamesResource
from .http import AsyncHttpTransport, ContentRating
from .oauth import OAuthResource
from .router import TokenRouterResource
from .studio import StudioResource


class AiChili:
    """Async AI Chili Ecosystem SDK client covering all 4 platform surfaces."""

    def __init__(
        self,
        *,
        api_key: str | None = None,
        access_token: str | None = None,
        rating: ContentRating = "sfw",
        game_slug: str | None = None,
        client_id: str | None = None,
        client_secret: str | None = None,
        router_base_url: str | None = None,
        character_api_base_url: str | None = None,
        character_web_base_url: str | None = None,
        studio_base_url: str | None = None,
        cinema_base_url: str | None = None,
        headers: dict[str, str] | None = None,
        timeout: float = 120.0,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.http = AsyncHttpTransport(
            api_key=api_key,
            access_token=access_token,
            rating=rating,
            game_slug=game_slug,
            client_id=client_id,
            client_secret=client_secret,
            router_base_url=router_base_url,
            character_api_base_url=character_api_base_url,
            character_web_base_url=character_web_base_url,
            studio_base_url=studio_base_url,
            cinema_base_url=cinema_base_url,
            headers=headers,
            timeout=timeout,
            transport=transport,
        )
        self.router = TokenRouterResource(self.http)
        self.characters = CharactersResource(self.http)
        self.alternatives = AlternativesResource(self.http)
        self.games = GamesResource(self.http)
        self.oauth = OAuthResource(self.http)
        self.studio = StudioResource(self.http)
        self.cinema = CinemaResource(self.http)

    @property
    def wallet(self) -> StudioResource:
        return self.studio

    def set_api_key(self, api_key: str | None) -> AiChili:
        self.http.api_key = api_key
        return self

    def set_access_token(self, access_token: str | None) -> AiChili:
        self.http.access_token = access_token
        return self

    def set_rating(self, rating: ContentRating) -> AiChili:
        self.http.rating = rating
        return self

    def set_game_slug(self, game_slug: str | None) -> AiChili:
        self.http.game_slug = game_slug
        return self

    async def aclose(self) -> None:
        await self.http.aclose()

    async def __aenter__(self) -> AiChili:  # noqa: PYI034
        return self

    async def __aexit__(self, *_exc: object) -> None:
        await self.aclose()


class _SyncProxy:
    def __init__(self, target: Any, loop: asyncio.AbstractEventLoop) -> None:
        self._target = target
        self._loop = loop

    def __getattr__(self, name: str) -> Any:
        attr = getattr(self._target, name)
        if inspect.iscoroutinefunction(attr):

            def _sync_call(*args: Any, **kwargs: Any) -> Any:
                return self._loop.run_until_complete(attr(*args, **kwargs))

            return _sync_call
        if hasattr(attr, "__dict__") and not isinstance(attr, (dict, list, str, bytes, int, float)):
            return _SyncProxy(attr, self._loop)
        return attr


class SyncAiChili:
    """Synchronous convenience wrapper over ``AiChili`` for scripts & game servers."""

    def __init__(self, **kwargs: Any) -> None:
        self._loop = asyncio.new_event_loop()
        self._async = AiChili(**kwargs)
        self.router = _SyncProxy(self._async.router, self._loop)
        self.characters = _SyncProxy(self._async.characters, self._loop)
        self.alternatives = _SyncProxy(self._async.alternatives, self._loop)
        self.games = _SyncProxy(self._async.games, self._loop)
        self.oauth = _SyncProxy(self._async.oauth, self._loop)
        self.studio = _SyncProxy(self._async.studio, self._loop)
        self.cinema = _SyncProxy(self._async.cinema, self._loop)

    @property
    def wallet(self) -> Any:
        return self.studio

    @property
    def http(self) -> AsyncHttpTransport:
        return self._async.http

    def close(self) -> None:
        try:
            self._loop.run_until_complete(self._async.aclose())
        finally:
            self._loop.close()

    def __enter__(self) -> SyncAiChili:  # noqa: PYI034
        return self

    def __exit__(self, *_exc: object) -> None:
        self.close()
