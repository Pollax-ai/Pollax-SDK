"""API keys resource"""

from typing import List, Optional, TYPE_CHECKING
from ..models import ApiKey

if TYPE_CHECKING:
    from ..client import Pollax


class ApiKeysResource:
    """API Keys API resource"""

    def __init__(self, client: "Pollax"):
        self._client = client

    def create(
        self,
        name: str,
        permissions: Optional[List[str]] = None,
        *,
        mode: Optional[str] = None,
        expires_in_days: Optional[int] = None,
    ) -> dict:
        """Create a new API key. ``key`` holds it in full, this once only.

        ``mode="test"`` makes a ``sk_test_`` key, whose calls are simulated and free.
        """
        body: dict = {"name": name, "permissions": permissions or []}
        if mode:
            body["mode"] = mode
        if expires_in_days:
            body["expiresInDays"] = expires_in_days
        made = self._client.request("POST", "/api/v1/api-keys", json=body)
        return {**made, "key": made.get("apiKey"), "key_prefix": made.get("keyPrefix")}

    def list(self) -> List[ApiKey]:
        """List all API keys."""
        response = self._client.request("GET", "/api/v1/api-keys")
        return [ApiKey(**item) for item in response.get("apiKeys") or []]

    def revoke(self, key_id: str) -> dict:
        """Revoke an API key."""
        return self._client.request("DELETE", f"/api/v1/api-keys/{key_id}")
