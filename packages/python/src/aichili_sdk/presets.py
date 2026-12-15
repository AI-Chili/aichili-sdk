"""AssetPresets and WrappedAlternative helpers for game-adapted Character Alternatives."""

from __future__ import annotations

from typing import Any


class AssetPresets:
    @staticmethod
    def portrait(
        *,
        slot_key: str = "portrait",
        label: str = "Adapted Character Portrait",
        prompt_hint: str = "",
        nsfw: bool = False,
    ) -> dict[str, Any]:
        return {
            "slot_key": slot_key,
            "kind": "image",
            "category": "portrait",
            "label": label,
            "prompt_hint": prompt_hint,
            "nsfw": nsfw,
            "is_anchor": True,
        }

    @staticmethod
    def walk_sprite_sheet_4dir(
        *,
        slot_key: str = "walk_sheet",
        label: str = "4-Dir Walk Sprite Sheet",
        frame_width: int = 64,
        frame_height: int = 64,
        frames_per_dir: int = 4,
        fps: int = 8,
        prompt_hint: str = "",
        nsfw: bool = False,
    ) -> dict[str, Any]:
        return {
            "slot_key": slot_key,
            "kind": "sprite_sheet",
            "category": "sprite",
            "label": label,
            "prompt_hint": prompt_hint,
            "nsfw": nsfw,
            "spec": {
                "directions": ["down", "left", "right", "up"],
                "frames_per_dir": frames_per_dir,
                "frame_width": frame_width,
                "frame_height": frame_height,
                "fps": fps,
            },
        }

    @staticmethod
    def skill_animation(
        *,
        slot_key: str,
        label: str,
        prompt_hint: str = "",
        frame_width: int = 64,
        frame_height: int = 64,
        frames: int = 4,
        fps: int = 10,
        nsfw: bool = False,
    ) -> dict[str, Any]:
        return {
            "slot_key": slot_key,
            "kind": "animation",
            "category": "skill",
            "label": label,
            "prompt_hint": prompt_hint,
            "nsfw": nsfw,
            "spec": {
                "directions": ["down"],
                "frames_per_dir": frames,
                "frame_width": frame_width,
                "frame_height": frame_height,
                "fps": fps,
            },
        }

    @staticmethod
    def scene_image(
        *,
        slot_key: str,
        label: str,
        prompt_hint: str,
        category: str | None = None,
        nsfw: bool = False,
    ) -> dict[str, Any]:
        return {
            "slot_key": slot_key,
            "kind": "scene",
            "category": category or ("cg" if nsfw else "scene"),
            "label": label,
            "prompt_hint": prompt_hint,
            "nsfw": nsfw,
        }

    @staticmethod
    def scene_video(
        *,
        slot_key: str,
        label: str,
        prompt_hint: str,
        duration_s: int = 5,
        resolution: str = "768p",
        aspect_ratio: str = "16:9",
        nsfw: bool = False,
    ) -> dict[str, Any]:
        return {
            "slot_key": slot_key,
            "kind": "video",
            "category": "video",
            "label": label,
            "prompt_hint": prompt_hint,
            "nsfw": nsfw,
            "spec": {
                "duration_s": duration_s,
                "resolution": resolution,
                "aspect_ratio": aspect_ratio,
            },
        }

    @staticmethod
    def voice_line(
        *,
        slot_key: str,
        label: str,
        line_text: str,
        nsfw: bool = False,
    ) -> dict[str, Any]:
        return {
            "slot_key": slot_key,
            "kind": "audio",
            "category": "voice",
            "label": label,
            "prompt_hint": line_text,
            "nsfw": nsfw,
        }


class WrappedAlternative(dict):
    """Dict-compatible wrapper with ergonomic attribute & sprite-atlas helpers."""

    @property
    def id(self) -> str:
        return str(self.get("id", ""))

    @property
    def character_id(self) -> str:
        return str(self.get("character_id", ""))

    @property
    def game_slug(self) -> str:
        return str(self.get("game_slug", ""))

    @property
    def label(self) -> str:
        return str(self.get("label", ""))

    @property
    def role(self) -> str:
        return str(self.get("role", ""))

    @property
    def status(self) -> str:
        return str(self.get("status", ""))

    @property
    def nsfw(self) -> bool:
        return bool(self.get("nsfw", False))

    @property
    def metadata(self) -> dict[str, Any]:
        val = self.get("metadata")
        return val if isinstance(val, dict) else {}

    @property
    def assets(self) -> list[dict[str, Any]]:
        val = self.get("assets")
        return val if isinstance(val, list) else []

    def asset(self, slot_key: str) -> dict[str, Any] | None:
        for item in self.assets:
            if item.get("slot_key") == slot_key:
                return item
        return None

    def assets_by_category(self, category: str) -> list[dict[str, Any]]:
        return [item for item in self.assets if item.get("category") == category]

    def media_url(self, slot_key: str) -> str | None:
        item = self.asset(slot_key)
        return item.get("media_url") if item else None

    def sprite_atlas(self, slot_key: str = "walk_sheet") -> dict[str, Any] | None:
        item = self.asset(slot_key)
        meta = item.get("metadata") if isinstance(item, dict) else None
        atlas = meta.get("atlas") if isinstance(meta, dict) else None
        return atlas if isinstance(atlas, dict) else None
