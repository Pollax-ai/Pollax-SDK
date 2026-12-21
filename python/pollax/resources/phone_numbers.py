"""Phone numbers resource"""

from typing import Any, Dict, List, Optional, TYPE_CHECKING
from ..models import PhoneNumber

if TYPE_CHECKING:
    from ..client import Pollax


def _as_phone_list(response) -> List[PhoneNumber]:
    if isinstance(response, list):
        items = response
    elif isinstance(response, dict):
        items = response.get("numbers") or response.get("data") or []
    else:
        items = []
    return [PhoneNumber(**item) if isinstance(item, dict) else item for item in items]


class PhoneNumbersResource:
    """Phone Numbers API resource"""

    def __init__(self, client: "Pollax"):
        self._client = client

    def list(self) -> List[PhoneNumber]:
        """List all phone numbers."""
        response = self._client.request("GET", "/api/v1/phone-numbers")
        return _as_phone_list(response)

    def retrieve(self, number_id: str) -> PhoneNumber:
        """One number on the account."""
        return PhoneNumber(**self._client.request("GET", f"/api/v1/phone-numbers/{number_id}"))

    def list_incoming_messages(self) -> List[dict]:
        """Campaign messages a number can play to people who call it."""
        return self._client.request("GET", "/api/v1/phone-numbers/incoming-messages")

    def update_incoming_settings(
        self,
        phone_number_ids: List[str],
        mode: str,
        message: Optional[dict] = None,
        forward: Optional[dict] = None,
        forward_on_key: Optional[bool] = None,
        call_back: Optional[bool] = None,
    ) -> dict:
        """Choose what your numbers do when someone calls them.

        Args:
            phone_number_ids: Up to 100 of your numbers.
            mode: ``agent`` (the assigned AI agent answers), ``message`` (play a
                campaign's message), ``forward`` (connect another phone) or
                ``log`` (only record the call).
            message: For ``message``: ``{"campaign_id": ...}`` from
                ``list_incoming_messages``, plus ``collect_input``,
                ``accept_yes``, ``accept_key`` and ``reply_wait_sec``.
            forward: For ``forward`` or ``forward_on_key``: ``{"to": "9876543210",
                "limit": 2}``. ``limit`` is calls forwarded at once (1 to 20).
            forward_on_key: With ``message``: connect callers who press a key.
            call_back: With ``message``: call back people whose call dropped.

        Returns:
            ``{"updated": n, "incoming_settings": {...}, "problems": [...]}``
        """
        body = {
            "phone_number_ids": phone_number_ids, "mode": mode, "message": message,
            "forward": forward, "forward_on_key": forward_on_key, "call_back": call_back,
        }
        return self._client.request(
            "POST",
            "/api/v1/phone-numbers/incoming-settings",
            json={name: value for name, value in body.items() if value is not None},
        )

    def list_unassigned(self) -> List[PhoneNumber]:
        """Numbers already on the account that no agent uses."""
        return _as_phone_list(self._client.request("GET", "/api/v1/phone-numbers/available"))

    def search(
        self,
        country_code: Optional[str] = None,
        area_code: Optional[str] = None,
        contains: Optional[str] = None,
        limit: int = 10,
    ) -> List[dict]:
        """Numbers you can buy now."""
        response = self._client.request(
            "GET", "/api/v1/phone-numbers/catalog", params={"country_iso": country_code or "IN"}
        )
        wanted = [str(digits) for digits in (contains, area_code) if digits]
        numbers = [
            {**n, "phone_number": n.get("phone_number") or n.get("e164")}
            for n in response.get("numbers") or []
        ]
        return [n for n in numbers if all(d in n["phone_number"] for d in wanted)][:limit]

    def purchase(self, phone_number: str) -> PhoneNumber:
        """Purchase a phone number."""
        response = self._client.request(
            "POST",
            "/api/v1/phone-numbers",
            json={"phone_number": phone_number},
        )
        return PhoneNumber(**response)

    def update(self, number_id: str, **kwargs) -> PhoneNumber:
        """Update a owned phone number (e.g. auto_renew=True/False)."""
        response = self._client.request(
            "PUT",
            f"/api/v1/phone-numbers/{number_id}",
            json=kwargs,
        )
        return PhoneNumber(**response)

    def release(self, number_id: str) -> dict:
        """Release a phone number."""
        return self._client.request("DELETE", f"/api/v1/phone-numbers/{number_id}")

    def get_number_request(self) -> Optional[dict]:
        """Get the open dedicated-number request for this account, if any."""
        response = self._client.request("GET", "/api/v1/phone-numbers/number-request")
        if isinstance(response, dict):
            return response.get("request")
        return None

    def request_number(self, **kwargs) -> dict:
        """Ask Pollax for a dedicated inbound number.

        Common fields: name, email, phone, note, requested_via.
        Returns ``{"created": bool, "request": dict|None}``.
        """
        response = self._client.request(
            "POST",
            "/api/v1/phone-numbers/number-request",
            json=kwargs or {},
        )
        return {
            "created": bool(response.get("created")) if isinstance(response, dict) else False,
            "request": (response.get("request") if isinstance(response, dict) else None),
        }

    def assign(self, number_id: str, agent_id: str) -> PhoneNumber:
        """Assign a phone number to an agent."""
        response = self._client.request(
            "POST",
            f"/api/v1/phone-numbers/{number_id}/assign",
            json={"agent_id": agent_id},
        )
        return PhoneNumber(**response)

    def unassign(self, number_id: str) -> PhoneNumber:
        """Unassign a phone number from its agent."""
        response = self._client.request(
            "POST",
            f"/api/v1/phone-numbers/{number_id}/unassign",
        )
        return PhoneNumber(**response)

    def provision(self, number_id: str, inbound_provider: Optional[str] = None, **kwargs) -> dict:
        """Provision inbound telephony for a number."""
        body = dict(kwargs)
        if inbound_provider:
            body["inbound_provider"] = inbound_provider
        return self._client.request(
            "POST",
            f"/api/v1/phone-numbers/{number_id}/provision",
            json=body,
        )

    def deprovision(self, number_id: str) -> dict:
        """Deprovision inbound telephony for a number."""
        return self._client.request(
            "POST",
            f"/api/v1/phone-numbers/{number_id}/deprovision",
        )
