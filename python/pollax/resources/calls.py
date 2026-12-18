"""Calls resource"""

from typing import List, Optional, TYPE_CHECKING
from ..models import Call

if TYPE_CHECKING:
    from ..client import Pollax


class CallsResource:
    """Calls API resource"""

    def __init__(self, client: "Pollax"):
        self._client = client

    def create(
        self,
        agent_id: str,
        to_number: str,
        from_number: Optional[str] = None,
        metadata: Optional[dict] = None,
        enable_voicemail: Optional[bool] = None,
        voicemail_message: Optional[str] = None,
        announcement_message: Optional[str] = None,
        variables: Optional[dict] = None,
        *,
        idempotency_key: Optional[str] = None,
    ) -> Call:
        """Create a new voice call.

        Args:
            agent_id: ID of the agent to deploy on the call.
            to_number: Destination phone number in E.164 format.
            from_number: Optional Pollax-owned outbound number.
            metadata: Tenant-defined metadata passed through to webhooks.
            idempotency_key: Optional value sent as the ``Idempotency-Key``
                header. Pollax caches the response for 24 hours; a retry with
                the same key and same body replays the original response
                without dialing a second call. See
                https://docs.pollax.ai/api#idempotency.
        """
        data = {
            "agent_id": agent_id,
            "to_number": to_number,
            "from_number": from_number,
            "metadata": metadata or {},
        }
        if enable_voicemail is not None:
            data["enable_voicemail"] = enable_voicemail
        if voicemail_message:
            data["voicemail_message"] = voicemail_message
        if announcement_message:
            data["announcement_message"] = announcement_message
        if variables:
            data["variables"] = variables
        headers = {"Idempotency-Key": idempotency_key} if idempotency_key else None
        response = self._client.request("POST", "/api/v1/calls", json=data, headers=headers)
        return Call(**response)

    def _list_params(self, agent_id, status, direction, date_from, date_to, search, skip, limit, page):
        params = {"skip": skip, "limit": limit}
        if agent_id:
            params["agent_id"] = agent_id
        if status:
            params["status"] = status
        if direction:
            params["direction"] = direction
        if date_from:
            params["date_from"] = date_from
        if date_to:
            params["date_to"] = date_to
        if search:
            params["search"] = search
        if page is not None:
            params["page"] = page
        return params

    def list(
        self,
        agent_id: Optional[str] = None,
        status: Optional[str] = None,
        direction: Optional[str] = None,
        date_from: Optional[str] = None,
        date_to: Optional[str] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 100,
        page: Optional[int] = None,
    ) -> List[Call]:
        """List calls with optional filters (status, agent, direction, date range, search)."""
        params = self._list_params(agent_id, status, direction, date_from, date_to, search, skip, limit, page)
        response = self._client.request("GET", "/api/v1/calls", params=params)
        items = response.get("data", []) if isinstance(response, dict) else (response or [])
        return [Call(**item) for item in items]

    def list_page(
        self,
        agent_id: Optional[str] = None,
        status: Optional[str] = None,
        direction: Optional[str] = None,
        date_from: Optional[str] = None,
        date_to: Optional[str] = None,
        search: Optional[str] = None,
        skip: int = 0,
        limit: int = 100,
        page: Optional[int] = None,
    ) -> dict:
        """List calls WITH pagination metadata ({"data": [...], "pagination": {...}})."""
        params = self._list_params(agent_id, status, direction, date_from, date_to, search, skip, limit, page)
        return self._client.request("GET", "/api/v1/calls", params=params)

    def retrieve(self, call_sid: str) -> Call:
        """Get a single call by SID."""
        response = self._client.request("GET", f"/api/v1/calls/{call_sid}")
        return Call(**response)

    def end(self, call_sid: str) -> Call:
        """End an active call."""
        response = self._client.request("POST", f"/api/v1/calls/{call_sid}/end")
        return Call(**response)

    def live(self, limit: Optional[int] = None) -> dict:
        """List live in-flight calls (Redis-backed mid-call state).

        Prefer this over repeatedly calling ``list()`` while calls are active.
        """
        params = {"limit": limit} if limit is not None else None
        return self._client.request("GET", "/api/v1/calls/live", params=params)

    def live_count(self) -> dict:
        """Count live in-flight calls for the authenticated tenant."""
        return self._client.request("GET", "/api/v1/calls/live/count")

    def transfer(self, call_sid: str, to_number: str) -> Call:
        """Transfer a call to another number."""
        response = self._client.request(
            "POST",
            f"/api/v1/calls/{call_sid}/transfer",
            json={"to_number": to_number},
        )
        return Call(**response)

    def get_transcript(self, call_sid: str) -> dict:
        """The finished call's transcript."""
        transcript = self._client.request("GET", f"/api/v1/calls/{call_sid}").get("transcript")
        if isinstance(transcript, list):
            lines = [
                f"{m.get('role') or m.get('speaker') or ''}: {m.get('text') or m.get('content') or ''}"
                for m in transcript
            ]
            return {"transcript": "\n".join(lines), "messages": transcript}
        return {"transcript": transcript or "", "messages": []}

    def get_recording(self, call_sid: str) -> dict:
        """Where the recording is stored. ``get_recording_audio`` returns the sound itself."""
        call = self._client.request("GET", f"/api/v1/calls/{call_sid}")
        return {"url": call.get("recording_url")}

    def get_recording_audio(self, call_sid: str) -> bytes:
        """The recording's audio bytes."""
        return self._client.request(
            "GET", f"/api/v1/calls/{call_sid}/recording-audio", response_type="bytes", timeout=120
        )

    def get_live_transcript(self, call_sid: str, after: int = 0) -> dict:
        """Lines spoken so far on a live call, from line ``after`` on."""
        return self._client.request(
            "GET", f"/api/v1/calls/{call_sid}/live-transcript", params={"after": after}
        )

    def join(self, call_sid: str, operator: Optional[dict] = None) -> dict:
        """A microphone token so a person can join a live AI call."""
        return self._client.request(
            "POST", f"/api/v1/calls/{call_sid}/join", json={"operator": operator}
        )

    def control(self, call_sid: str, action: str, operator: Optional[dict] = None) -> dict:
        """``hold`` the AI, ``resume`` it, or ``takeover`` the call."""
        return self._client.request(
            "POST",
            f"/api/v1/calls/{call_sid}/control",
            json={"action": action, "operator": operator},
        )

    def stats_summary(self, **filters) -> dict:
        """Totals for the calls matching the filters (made, answered, talk time)."""
        return self._client.request("GET", "/api/v1/calls/stats/summary", params=filters or None)

    def get_analysis(self, call_sid: str) -> Optional[dict]:
        """Best-effort post-call analysis (tries /analytics then /analysis)."""
        from ..errors import PollaxError, NotFoundError

        for path in (
            f"/api/v1/calls/{call_sid}/analytics",
            f"/api/v1/calls/{call_sid}/analysis",
        ):
            try:
                res = self._client.request("GET", path)
                if isinstance(res, dict):
                    return res.get("data") or res.get("analysis") or res
                return res
            except (NotFoundError, PollaxError):
                continue
        return None

    def list_transfers(self, **params) -> dict:
        """List call transfers with optional filters + pagination."""
        return self._client.request("GET", "/api/v1/calls/transfers", params=params or None)

    def broadcast_history(self, limit: Optional[int] = None) -> dict:
        """Recent one-way broadcast history for the account."""
        params = {"limit": limit} if limit is not None else None
        return self._client.request("GET", "/api/v1/calls/broadcast-history", params=params)
