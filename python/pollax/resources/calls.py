"""Calls resource"""

from datetime import datetime
from typing import Any, List, Optional, TYPE_CHECKING, Union
from ..models import Call

if TYPE_CHECKING:
    from ..client import Pollax


def _query(**filters: Any) -> Optional[dict]:
    """Query parameters: only what was given, with times in the form the API reads."""
    return {
        name: value.isoformat() if isinstance(value, datetime) else value
        for name, value in filters.items()
        if value is not None
    } or None


class CallsResource:
    """Calls API resource"""

    def __init__(self, client: "Pollax"):
        self._client = client

    def create(
        self,
        agent_id: Optional[str] = None,
        to_number: Optional[str] = None,
        from_number: Optional[str] = None,
        metadata: Optional[dict] = None,
        enable_voicemail: Optional[bool] = None,
        voicemail_message: Optional[str] = None,
        announcement_message: Optional[str] = None,
        variables: Optional[dict] = None,
        *,
        broadcast: Optional[Union[str, dict]] = None,
        idempotency_key: Optional[str] = None,
    ) -> Call:
        """Create a new voice call.

        Args:
            agent_id: ID of the agent to deploy on the call. Leave it out with
                ``broadcast`` or ``announcement_message``.
            to_number: Destination phone number in E.164 format. Required.
            from_number: Optional Pollax-owned outbound number.
            metadata: Tenant-defined metadata passed through to webhooks.
            broadcast: A one-way message instead of an AI conversation: its
                text, or a dict with ``message``, ``language``, ``voice_id``.
            idempotency_key: Optional value sent as the ``Idempotency-Key``
                header. Pollax caches the response for 24 hours; a retry with
                the same key and same body replays the original response
                without dialing a second call. See
                https://docs.pollax.ai/api#idempotency.
        """
        if not to_number:
            raise ValueError("calls.create needs a to_number")
        data: dict = {"to_number": to_number, "metadata": metadata or {}}
        if agent_id:
            data["agent_id"] = agent_id
        if from_number:
            data["from_number"] = from_number
        if broadcast:
            data["broadcast"] = broadcast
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
        **filters: Any,
    ) -> List[Call]:
        """List calls. Takes every filter ``list_page`` takes."""
        response = self.list_page(
            agent_id, status, direction, date_from, date_to, search, skip, limit, page, **filters
        )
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
        **filters: Any,
    ) -> dict:
        """List calls WITH pagination metadata ({"data": [...], "pagination": {...}}).

        Args:
            date_from, date_to: Days, ``YYYY-MM-DD``.
            search: Part of a phone number or an agent's name.
            **filters: ``campaign_id``; ``created_from`` and ``created_before``
                (a ``datetime`` with its time zone, or
                ``"2026-12-21T00:00:00+05:30"``); ``duration_min`` and
                ``duration_max`` in seconds; ``transferred``, ``is_callback``
                and ``hide_refused`` (True or False); ``sort_by`` (date,
                direction, agent, phone, duration, status, cost) with
                ``sort_dir`` (asc, desc).
        """
        params = _query(
            agent_id=agent_id or None, status=status or None, direction=direction or None,
            date_from=date_from or None, date_to=date_to or None, search=search or None,
            skip=skip, limit=limit, page=page, **filters,
        )
        return self._client.request("GET", "/api/v1/calls", params=params)

    def export(self, timeout: Optional[float] = None, **filters: Any) -> str:
        """Every matching call as CSV text. No time limit unless you pass one.

        Takes the filters and sorting of ``list_page``, plus ``timezone`` for
        the dates in the file and ``columns`` (names separated by commas).

        Example:
            >>> csv = client.calls.export(campaign_id="c_1", timezone="Asia/Kolkata")
        """
        return self._client.request(
            "GET", "/api/v1/calls/export", params=_query(**filters),
            response_type="text", timeout=timeout,
        )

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

    def transfer(
        self,
        call_sid: str,
        to_number: Optional[str] = None,
        *,
        to_agent_id: Optional[str] = None,
        queue_name: Optional[str] = None,
        prefer_queue: Optional[bool] = None,
        reason: Optional[str] = None,
        transfer_type: Optional[str] = None,
    ) -> dict:
        """Transfer a live call to a phone number, a person on your team or a queue.

        Args:
            to_number: Phone number to connect.
            to_agent_id: A person from your human agents, instead of a number.
            queue_name: Queue to use when neither is given.
            prefer_queue: Use the queue even when the agent has a number set.
            reason: Why, for your records.
            transfer_type: ``cold`` (default), or ``warm`` to tell the person
                about the call before connecting them.

        Returns:
            ``{"success": True, "destination": {...}, "message": "..."}``
        """
        body = {
            "to_external_number": to_number, "to_agent_id": to_agent_id, "queue_name": queue_name,
            "prefer_queue": prefer_queue, "reason": reason, "transfer_type": transfer_type,
        }
        return self._client.request(
            "POST",
            f"/api/v1/calls/{call_sid}/transfer",
            json={name: value for name, value in body.items() if value is not None},
        )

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

    def stats_summary(self, **filters: Any) -> dict:
        """Totals for the calls matching the filters (made, answered, talk time).

        Takes the filters of ``list_page``. ``status`` and ``direction`` are
        ignored: the answer counts each of them.
        """
        return self._client.request("GET", "/api/v1/calls/stats/summary", params=_query(**filters))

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
