"""Callbacks resource"""

from typing import Any, TYPE_CHECKING

if TYPE_CHECKING:
    from ..client import Pollax


class CallbacksResource:
    """Call-backs the agents promised, and the ones you plan yourself."""

    def __init__(self, client: "Pollax"):
        self._client = client

    def list(self, **filters: Any) -> dict:
        """List call-backs: ``{"data": [...], "counts": {...}, "pagination": {...}}``."""
        return self._client.request("GET", "/api/v1/callbacks", params=filters or None)

    def update(self, callback_id: str, **changes: Any) -> dict:
        """Move (``due_at``), cancel (``status="cancelled"``), assign or rename a call-back."""
        response = self._client.request("PATCH", f"/api/v1/callbacks/{callback_id}", json=changes)
        return response.get("data") or response

    def call_now(self, callback_id: str) -> dict:
        """Place the call-back now, even outside calling hours."""
        return self._client.request("POST", f"/api/v1/callbacks/{callback_id}/call-now")
