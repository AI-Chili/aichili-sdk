"""Async HTTP transport with Cloudflare UA, SFW/NSFW host selection, and chgs_* routing."""

from __future__ import annotations

from typing import Any, Literal

import httpx

SDK_VERSION = "0.1.0"
DEFAULT_USER_AGENT = f"curl/8.4.0 aichili-sdk/{SDK_VERSION}"

ContentRating = Literal["sfw", "nsfw"]
SurfaceName = Literal["router", "character", "studio", "cinema"]

DEFAULT_HOSTS = {
    "router_sfw": "https://token-api.aichili.ai",
    "router_nsfw": "https://token-api.aichili.red",
    "character_api": "https://character.aichili.ai/api/pet",
    "character_web": "https://character.aichili.ai",
    "studio": "https://videoapi.aichili.ai",
    "cinema_sfw": "https://api.chilicut.tv",
    "cinema_nsfw": "https://api.chilicut.red",
}


class AiChiliError(RuntimeError):
    """Structured error raised on non-2xx AI Chili ecosystem responses."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        detail: Any = None,
        url: str = "",
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.detail = detail
        self.url = url


class AsyncHttpTransport:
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
        self.api_key = api_key
        self.access_token = access_token
        self.rating: ContentRating = rating
        self.game_slug = game_slug
        self.client_id = client_id
        self.client_secret = client_secret
        self.router_base_url = router_base_url.rstrip("/") if router_base_url else None
        self.character_api_base_url = (
            character_api_base_url or DEFAULT_HOSTS["character_api"]
        ).rstrip("/")
        self.character_web_base_url = (
            character_web_base_url or DEFAULT_HOSTS["character_web"]
        ).rstrip("/")
        self.studio_base_url = (studio_base_url or DEFAULT_HOSTS["studio"]).rstrip("/")
        self.cinema_base_url = cinema_base_url.rstrip("/") if cinema_base_url else None
        self.extra_headers = dict(headers or {})
        self.timeout = timeout
        self._client = httpx.AsyncClient(timeout=timeout, transport=transport)

    async def aclose(self) -> None:
        await self._client.aclose()

    def is_delegated_game_grant(self) -> bool:
        return bool(self.access_token and self.access_token.startswith("chgs_"))

    def resolve_base_url(
        self,
        surface: SurfaceName,
        rating_override: ContentRating | None = None,
        *,
        direct_router: bool = False,
    ) -> str:
        eff_rating = rating_override or self.rating
        if surface == "router":
            if self.router_base_url:
                return self.router_base_url
            if not direct_router and self.is_delegated_game_grant():
                return self.character_api_base_url
            return (
                DEFAULT_HOSTS["router_nsfw"]
                if eff_rating == "nsfw"
                else DEFAULT_HOSTS["router_sfw"]
            )
        if surface == "character":
            return self.character_api_base_url
        if surface == "studio":
            return self.studio_base_url
        if self.cinema_base_url:
            return self.cinema_base_url
        return (
            DEFAULT_HOSTS["cinema_nsfw"]
            if eff_rating == "nsfw"
            else DEFAULT_HOSTS["cinema_sfw"]
        )

    def resolve_bearer(self, surface: SurfaceName) -> str | None:
        if surface == "character":
            return self.access_token or self.api_key
        if surface == "router":
            if self.is_delegated_game_grant():
                return self.access_token
            return self.api_key or self.access_token
        if surface == "studio":
            # Video Studio accepts Supabase JWTs or chili_sk_* API keys, never chgs_* game tokens.
            user_jwt = None if self.is_delegated_game_grant() else self.access_token
            return user_jwt or self.api_key
        # Cinema (ChiliCut / OnlyChili) accepts optional Supabase JWTs; never send chgs_* or chili_sk_*.
        return None if self.is_delegated_game_grant() else self.access_token

    def _build_headers(
        self,
        surface: SurfaceName,
        *,
        auth: bool = True,
        rating: ContentRating | None = None,
        idempotency_key: str | None = None,
        headers: dict[str, str] | None = None,
    ) -> dict[str, str]:
        out: dict[str, str] = {
            "User-Agent": DEFAULT_USER_AGENT,
            **self.extra_headers,
        }
        if auth:
            tok = self.resolve_bearer(surface)
            if tok:
                out["Authorization"] = f"Bearer {tok}"
        if surface == "router" and self.is_delegated_game_grant():
            out["X-AiChili-Content-Rating"] = rating or self.rating
        if idempotency_key:
            out["Idempotency-Key"] = idempotency_key
        if headers:
            out.update(headers)
        return out

    async def request_raw(
        self,
        surface: SurfaceName,
        method: str,
        path: str,
        *,
        json_body: Any = None,
        data: dict[str, Any] | None = None,
        files: Any = None,
        params: dict[str, Any] | None = None,
        auth: bool = True,
        direct_router: bool | None = None,
        rating: ContentRating | None = None,
        idempotency_key: str | None = None,
        headers: dict[str, str] | None = None,
    ) -> httpx.Response:
        eff_direct = (not auth) if direct_router is None else direct_router
        base = self.resolve_base_url(surface, rating, direct_router=eff_direct)
        clean_path = path if path.startswith("/") else f"/{path}"
        url = f"{base}{clean_path}"
        clean_params = (
            {k: v for k, v in params.items() if v is not None} if params else None
        )
        req_headers = self._build_headers(
            surface,
            auth=auth,
            rating=rating,
            idempotency_key=idempotency_key,
            headers=headers,
        )
        resp = await self._client.request(
            method,
            url,
            json=json_body,
            data=data,
            files=files,
            params=clean_params,
            headers=req_headers,
        )
        if resp.status_code >= 400:
            self._raise_for_response(resp, url)
        return resp

    async def request_json(
        self,
        surface: SurfaceName,
        method: str,
        path: str,
        *,
        json_body: Any = None,
        data: dict[str, Any] | None = None,
        files: Any = None,
        params: dict[str, Any] | None = None,
        auth: bool = True,
        direct_router: bool | None = None,
        rating: ContentRating | None = None,
        idempotency_key: str | None = None,
        headers: dict[str, str] | None = None,
    ) -> Any:
        resp = await self.request_raw(
            surface,
            method,
            path,
            json_body=json_body,
            data=data,
            files=files,
            params=params,
            auth=auth,
            direct_router=direct_router,
            rating=rating,
            idempotency_key=idempotency_key,
            headers=headers,
        )
        if resp.status_code == 204 or not resp.content:
            return {}
        return resp.json()

    async def request_text(
        self,
        surface: SurfaceName,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        auth: bool = True,
        direct_router: bool | None = None,
        rating: ContentRating | None = None,
        headers: dict[str, str] | None = None,
    ) -> str:
        resp = await self.request_raw(
            surface,
            method,
            path,
            params=params,
            auth=auth,
            direct_router=direct_router,
            rating=rating,
            headers=headers,
        )
        return resp.text

    async def request_bytes(
        self,
        surface: SurfaceName,
        method: str,
        path: str,
        *,
        json_body: Any = None,
        params: dict[str, Any] | None = None,
        auth: bool = True,
        rating: ContentRating | None = None,
        idempotency_key: str | None = None,
        headers: dict[str, str] | None = None,
    ) -> bytes:
        resp = await self.request_raw(
            surface,
            method,
            path,
            json_body=json_body,
            params=params,
            auth=auth,
            rating=rating,
            idempotency_key=idempotency_key,
            headers=headers,
        )
        return resp.content

    def _raise_for_response(self, resp: httpx.Response, url: str) -> None:
        parsed: Any = None
        try:
            parsed = resp.json()
        except ValueError:
            parsed = resp.text
        code = f"http_{resp.status_code}"
        message = f"AI Chili API request failed ({resp.status_code})"
        if isinstance(parsed, dict):
            inner = (
                parsed["detail"]
                if isinstance(parsed.get("detail"), dict)
                else parsed["error"]
                if isinstance(parsed.get("error"), dict)
                else parsed
            )
            if isinstance(inner.get("code"), str):
                code = inner["code"]
            elif isinstance(inner.get("type"), str):
                code = inner["type"]
            if isinstance(inner.get("message"), str):
                message = inner["message"]
            elif isinstance(parsed.get("detail"), str):
                message = parsed["detail"]
            elif isinstance(parsed.get("error"), str):
                message = parsed["error"]
        elif isinstance(parsed, str) and parsed.strip():
            message = parsed.strip()[:300]
        raise AiChiliError(resp.status_code, code, message, detail=parsed, url=url)
