"""Surface 2d: OAuth 2.0 PKCE + confidential secret & player grants resource."""

from __future__ import annotations

from typing import Any
from urllib.parse import quote, urlencode

from .http import AsyncHttpTransport
from .pkce import generate_pkce_pair, random_state

DEFAULT_SCOPES = [
    "characters:read",
    "alternatives:read",
    "alternatives:write",
    "wallet:spend",
    "router:use",
]


class OAuthResource:
    def __init__(self, http: AsyncHttpTransport) -> None:
        self._http = http

    def build_connect_url(
        self,
        *,
        redirect_uri: str,
        client_id: str | None = None,
        scopes: list[str] | None = None,
        state: str | None = None,
        spend_cap_credits: int | None = None,
    ) -> dict[str, str]:
        cid = client_id or self._http.client_id
        if not cid:
            raise ValueError("client_id is required")
        verifier, challenge = generate_pkce_pair()
        eff_state = state or random_state()
        params: dict[str, str] = {
            "client_id": cid,
            "redirect_uri": redirect_uri,
            "code_challenge": challenge,
            "code_challenge_method": "S256",
            "scopes": ",".join(scopes or DEFAULT_SCOPES),
            "state": eff_state,
        }
        if spend_cap_credits is not None:
            params["spend_cap_credits"] = str(spend_cap_credits)
        url = f"{self._http.character_web_base_url}/connect?{urlencode(params)}"
        return {
            "url": url,
            "code_verifier": verifier,
            "code_challenge": challenge,
            "state": eff_state,
        }

    async def authorize(
        self,
        *,
        redirect_uri: str,
        code_challenge: str,
        client_id: str | None = None,
        scopes: list[str] | None = None,
        state: str | None = None,
        spend_cap_credits: int | None = None,
        confirm_nsfw_18plus: bool = False,
    ) -> dict[str, Any]:
        cid = client_id or self._http.client_id
        if not cid:
            raise ValueError("client_id is required")
        body: dict[str, Any] = {
            "client_id": cid,
            "redirect_uri": redirect_uri,
            "code_challenge": code_challenge,
            "scopes": scopes or DEFAULT_SCOPES,
            "confirm_nsfw_18plus": confirm_nsfw_18plus,
        }
        if state is not None:
            body["state"] = state
        if spend_cap_credits is not None:
            body["spend_cap_credits"] = spend_cap_credits
        return await self._http.request_json("character", "POST", "/v1/oauth/authorize", json_body=body)

    async def exchange_code(
        self,
        *,
        code: str,
        code_verifier: str,
        redirect_uri: str,
        client_id: str | None = None,
        client_secret: str | None = None,
    ) -> dict[str, Any]:
        cid = client_id or self._http.client_id
        if not cid:
            raise ValueError("client_id is required")
        payload: dict[str, Any] = {
            "grant_type": "authorization_code",
            "client_id": cid,
            "code": code,
            "code_verifier": code_verifier,
            "redirect_uri": redirect_uri,
        }
        secret = client_secret or self._http.client_secret
        if secret:
            payload["client_secret"] = secret
        tok = await self._http.request_json(
            "character", "POST", "/v1/oauth/token", json_body=payload, auth=False
        )
        if tok.get("access_token"):
            self._http.access_token = str(tok["access_token"])
        return tok

    async def refresh_access_token(
        self,
        *,
        refresh_token: str,
        client_id: str | None = None,
        client_secret: str | None = None,
    ) -> dict[str, Any]:
        cid = client_id or self._http.client_id
        if not cid:
            raise ValueError("client_id is required")
        payload: dict[str, Any] = {
            "grant_type": "refresh_token",
            "client_id": cid,
            "refresh_token": refresh_token,
        }
        secret = client_secret or self._http.client_secret
        if secret:
            payload["client_secret"] = secret
        tok = await self._http.request_json(
            "character", "POST", "/v1/oauth/token", json_body=payload, auth=False
        )
        if tok.get("access_token"):
            self._http.access_token = str(tok["access_token"])
        return tok

    async def list_grants(self) -> list[dict[str, Any]]:
        res = await self._http.request_json("character", "GET", "/v1/grants")
        return res if isinstance(res, list) else list(res.get("grants", []))

    async def update_grant(self, grant_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "PATCH", f"/v1/grants/{quote(grant_id, safe='')}", json_body=patch
        )

    async def revoke_grant(self, grant_id: str) -> dict[str, Any]:
        return await self._http.request_json(
            "character", "DELETE", f"/v1/grants/{quote(grant_id, safe='')}"
        )
