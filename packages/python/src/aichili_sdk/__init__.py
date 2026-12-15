"""Official AI Chili Ecosystem Python SDK."""

from .alternatives import AlternativesResource
from .characters import CharactersResource
from .cinema import CinemaResource
from .client import AiChili, SyncAiChili
from .games import GamesResource
from .http import (
    DEFAULT_HOSTS,
    DEFAULT_USER_AGENT,
    SDK_VERSION,
    AiChiliError,
    AsyncHttpTransport,
    ContentRating,
)
from .oauth import OAuthResource
from .pkce import generate_pkce_pair, random_state
from .presets import AssetPresets, WrappedAlternative
from .router import TokenRouterResource
from .studio import StudioResource

__all__ = [
    "DEFAULT_HOSTS",
    "DEFAULT_USER_AGENT",
    "SDK_VERSION",
    "AiChili",
    "AiChiliError",
    "AlternativesResource",
    "AssetPresets",
    "AsyncHttpTransport",
    "CharactersResource",
    "CinemaResource",
    "ContentRating",
    "GamesResource",
    "OAuthResource",
    "StudioResource",
    "SyncAiChili",
    "TokenRouterResource",
    "WrappedAlternative",
    "generate_pkce_pair",
    "random_state",
]
