"""OAuth 2.0 PKCE (RFC 7636 S256) helpers."""

from __future__ import annotations

import base64
import hashlib
import secrets


def random_state(byte_length: int = 24) -> str:
    return secrets.token_urlsafe(byte_length)


def generate_pkce_pair() -> tuple[str, str]:
    """Return ``(code_verifier, code_challenge)`` using S256."""
    verifier = secrets.token_urlsafe(48)
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
    return verifier, challenge
