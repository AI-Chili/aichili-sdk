"""Surface 4: ChiliCut (SFW api.chilicut.tv) & OnlyChili (NSFW api.chilicut.red) Cinema API."""

from __future__ import annotations

from typing import Any
from urllib.parse import quote

from .http import AsyncHttpTransport, ContentRating


class CinemaResource:
    def __init__(self, http: AsyncHttpTransport) -> None:
        self._http = http

    # ---- Feeds ----

    async def feed_home(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/feed/home", params=params, rating=rating
        )

    async def feed_following(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/feed/following", params=params, rating=rating
        )

    async def feed_shorts(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/feed/shorts", params=params, rating=rating
        )

    async def feed_trending(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/feed/trending", params=params, rating=rating
        )

    async def feed_latest(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/feed/latest", params=params, rating=rating
        )

    async def feed_dramas(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/feed/latest/dramas", params=params, rating=rating
        )

    async def posting_creators(self, *, rating: ContentRating | None = None) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/feed/posting-creators", rating=rating
        )

    # ---- Search ----

    async def search_videos(
        self, q: str, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/search", params={"q": q, **params}, rating=rating
        )

    async def search_channels(
        self, q: str, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/search/channels", params={"q": q, **params}, rating=rating
        )

    # ---- Videos ----

    async def list_my_videos(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/videos/mine", params=params, rating=rating
        )

    async def get_video(
        self, video_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", f"/v1/videos/{quote(video_id, safe='')}", rating=rating
        )

    async def create_video(
        self, body: dict[str, Any], *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "POST", "/v1/videos", json_body=body, rating=rating
        )

    async def update_video(
        self, video_id: str, patch: dict[str, Any], *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "PATCH", f"/v1/videos/{quote(video_id, safe='')}", json_body=patch, rating=rating
        )

    async def publish_video(
        self, video_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "POST", f"/v1/videos/{quote(video_id, safe='')}/publish", json_body={}, rating=rating
        )

    async def unpublish_video(
        self, video_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "POST", f"/v1/videos/{quote(video_id, safe='')}/unpublish", json_body={}, rating=rating
        )

    async def delete_video(
        self, video_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "DELETE", f"/v1/videos/{quote(video_id, safe='')}", rating=rating
        )

    async def video_playback(
        self, video_id: str, body: dict[str, Any] | None = None, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema",
            "POST",
            f"/v1/videos/{quote(video_id, safe='')}/playback",
            json_body=body or {},
            rating=rating,
        )

    # ---- Posts ----

    async def list_posts(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/posts", params=params, rating=rating
        )

    async def list_my_posts(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/studio/posts", params=params, rating=rating
        )

    async def get_post(
        self, post_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", f"/v1/posts/{quote(post_id, safe='')}", rating=rating
        )

    async def create_post(
        self, body: dict[str, Any], *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "POST", "/v1/posts", json_body=body, rating=rating
        )

    async def publish_post(
        self, post_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "POST", f"/v1/posts/{quote(post_id, safe='')}/publish", json_body={}, rating=rating
        )

    async def delete_post(
        self, post_id: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "DELETE", f"/v1/posts/{quote(post_id, safe='')}", rating=rating
        )

    # ---- Channels, Library & Account ----

    async def get_channel(
        self, handle: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", f"/v1/channels/{quote(handle, safe='')}", rating=rating
        )

    async def follow_channel(
        self, handle: str, *, rating: ContentRating | None = None
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "POST", f"/v1/channels/{quote(handle, safe='')}/follow", json_body={}, rating=rating
        )

    async def me(self, *, rating: ContentRating | None = None) -> dict[str, Any]:
        return await self._http.request_json("cinema", "GET", "/v1/me", rating=rating)

    async def confirm_age(self, *, rating: ContentRating | None = None) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "POST", "/v1/me/age-confirmation", json_body={}, rating=rating
        )

    async def notifications(
        self, *, rating: ContentRating | None = None, **params: Any
    ) -> dict[str, Any]:
        return await self._http.request_json(
            "cinema", "GET", "/v1/notifications", params=params, rating=rating
        )
