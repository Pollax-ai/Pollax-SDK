"""Campaigns resource"""

from typing import Any, BinaryIO, List, Optional, TYPE_CHECKING, Union
from ..models import Campaign, Contact

if TYPE_CHECKING:
    from ..client import Pollax


def _given(**values: Any) -> Optional[dict]:
    """Only the values that were passed, or None when there are none."""
    return {k: v for k, v in values.items() if v is not None} or None


class CampaignsResource:
    """Campaigns API resource"""

    def __init__(self, client: "Pollax"):
        self._client = client

    def create(
        self,
        name: str,
        agent_id: Optional[str] = None,
        scheduled_time: Optional[str] = None,
        contacts: Optional[List[dict]] = None,
        enable_voicemail: Optional[bool] = None,
        voicemail_message: Optional[str] = None,
        announcement_message: Optional[str] = None,
        *,
        phone_number_ids: Optional[List[str]] = None,
        contacts_upload_id: Optional[str] = None,
        broadcast: Optional[dict] = None,
        start_immediately: Optional[bool] = None,
        idempotency_key: Optional[str] = None,
        **options: Any,
    ) -> Campaign:
        """Create a new campaign.

        Args:
            name: Campaign display name.
            agent_id: Agent to dispatch on every call.
            scheduled_time: Optional ISO 8601 timestamp to start the campaign.
            contacts: Up to 5,000 contact dicts (phone, name, plus any columns that
                fill ``{placeholders}``). For more, use ``preview_contacts``.
            phone_number_ids: Caller numbers, used in turn.
            contacts_upload_id: ``upload_id`` from ``preview_contacts``,
                ``reuse_contacts`` or ``stage_rerun``.
            broadcast: One-way message instead of an AI conversation, e.g.
                ``{"message": "...", "language": "te", "collect_input": True}``.
            start_immediately: Set False together with ``scheduled_time``.
            options: Any other campaign setting, such as
                ``concurrent_calls_limit``, ``auto_retry_enabled``, ``retry_on``,
                ``daily_auto_start_time`` or ``timezone``.
            idempotency_key: Optional ``Idempotency-Key`` header value.
                A retry with the same key and same body returns the cached
                response — protects against double-creating a campaign on
                client retry.
        """
        data = {
            "name": name,
            "agent_id": agent_id,
            "scheduled_time": scheduled_time,
            "contacts": contacts or [],
            **options,
        }
        if phone_number_ids:
            data["phone_number_ids"] = phone_number_ids
        if contacts_upload_id:
            data["contacts_upload_id"] = contacts_upload_id
        if broadcast:
            data["broadcast"] = broadcast
        if start_immediately is not None:
            data["start_immediately"] = start_immediately
        if enable_voicemail is not None:
            data["enable_voicemail"] = enable_voicemail
        if voicemail_message:
            data["voicemail_message"] = voicemail_message
        if announcement_message:
            data["announcement_message"] = announcement_message
        headers = {"Idempotency-Key": idempotency_key} if idempotency_key else None
        response = self._client.request("POST", "/api/v1/campaigns", json=data, headers=headers)
        return Campaign(**response)

    def list(
        self,
        status: Optional[str] = None,
        search: Optional[str] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> List[Campaign]:
        """List campaigns, newest first."""
        return self.list_page(status=status, search=search, limit=limit, offset=offset)["campaigns"]

    def list_page(
        self,
        status: Optional[str] = None,
        search: Optional[str] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> dict:
        """List campaigns with the total: ``{"campaigns": [...], "total": n}``."""
        params = _given(status=status, search=search, limit=limit, offset=offset)
        response = self._client.request("GET", "/api/v1/campaigns", params=params)
        if isinstance(response, list):
            response = {"campaigns": response}
        items = response.get("campaigns") or response.get("data") or []
        return {
            "campaigns": [Campaign(**item) for item in items],
            "total": response.get("total", len(items)),
        }

    def retrieve(self, campaign_id: str) -> Campaign:
        """Get a single campaign by ID."""
        response = self._client.request("GET", f"/api/v1/campaigns/{campaign_id}")
        return Campaign(**response)

    def update(self, campaign_id: str, **kwargs) -> Campaign:
        """Update a campaign."""
        response = self._client.request("PUT", f"/api/v1/campaigns/{campaign_id}", json=kwargs)
        return Campaign(**response)

    def delete(self, campaign_id: str) -> dict:
        """Delete a campaign."""
        return self._client.request("DELETE", f"/api/v1/campaigns/{campaign_id}")

    def start(self, campaign_id: str) -> Campaign:
        """Start a campaign."""
        response = self._client.request("POST", f"/api/v1/campaigns/{campaign_id}/start")
        return Campaign(**response)

    def pause(self, campaign_id: str, *, hangup_active: bool = False) -> Campaign:
        """Pause a running campaign.

        By default only stops new dials. Pass ``hangup_active=True`` to also
        disconnect live / ringing legs (never-answered legs become ``no_answer``).
        The hangup summary (if any) is available on ``campaign.hangup``.
        """
        response = self._client.request(
            "POST",
            f"/api/v1/campaigns/{campaign_id}/pause",
            json={"hangup_active": bool(hangup_active)},
        )
        return Campaign(**response)

    def hangup_active(self, campaign_id: str) -> dict:
        """Hang up live / ringing campaign calls without pausing dialing."""
        return self._client.request(
            "POST",
            f"/api/v1/campaigns/{campaign_id}/hangup-active",
        )

    def resume(self, campaign_id: str) -> Campaign:
        """Resume a paused campaign."""
        response = self._client.request("POST", f"/api/v1/campaigns/{campaign_id}/resume")
        return Campaign(**response)

    def complete(self, campaign_id: str) -> Campaign:
        """Stop a campaign (mark complete; no further calls are placed)."""
        response = self._client.request("POST", f"/api/v1/campaigns/{campaign_id}/complete")
        return Campaign(**response)

    def get_stats(self, campaign_id: str) -> dict:
        """Live totals for one campaign: contacts, calls made, answered, pickup rate."""
        response = self._client.request("GET", f"/api/v1/campaigns/{campaign_id}")
        return response.get("stats") or {}

    def get_analytics(self, campaign_id: str) -> dict:
        """Call outcomes, talk time, hourly spread, broadcast replies and number health."""
        return self._client.request("GET", f"/api/v1/campaigns/{campaign_id}/analytics")

    def get_logs(
        self, campaign_id: str, limit: Optional[int] = None, offset: Optional[int] = None
    ) -> dict:
        """Who did what and when: created, paused, settings changed, completed."""
        return self._client.request(
            "GET",
            f"/api/v1/campaigns/{campaign_id}/logs",
            params=_given(limit=limit, offset=offset),
        )

    def get_overview(self) -> dict:
        """Totals across every campaign on the account."""
        return self._client.request("GET", "/api/v1/campaigns/stats/overview")

    def update_time_controls(self, campaign_id: str, **controls: Any) -> Campaign:
        """Daily calling hours, in one time zone (India by default).

        Example:
            >>> client.campaigns.update_time_controls(
            ...     "campaign_123",
            ...     daily_auto_start_enabled=True, daily_auto_start_time="09:00",
            ...     daily_hard_stop_enabled=True, daily_hard_stop_time="21:00",
            ... )
        """
        return self._put(campaign_id, "time-controls", controls)

    def update_auto_retry(self, campaign_id: str, **settings: Any) -> Campaign:
        """Automatic retries: on or off, how many times, when, and after which results."""
        return self._put(campaign_id, "auto-retry", settings)

    def update_reschedule_settings(self, campaign_id: str, enabled: bool) -> Campaign:
        """Let the agent book a call back when the person asks for one."""
        return self._put(
            campaign_id, "reschedule-settings", {"call_rescheduling_enabled": bool(enabled)}
        )

    def _put(self, campaign_id: str, path: str, body: dict) -> Campaign:
        response = self._client.request(
            "PUT", f"/api/v1/campaigns/{campaign_id}/{path}", json=body
        )
        return Campaign(**response)

    def list_call_lines(
        self,
        campaign_id: str,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
        status: Optional[str] = None,
        interaction: Optional[str] = None,
        phone: Optional[str] = None,
        reply: Optional[str] = None,
        sort: Optional[str] = None,
        order: Optional[str] = None,
        reason: Optional[str] = None,
    ) -> Any:
        """Per-contact call lines: ``{"call_lines": [...], "total": n}``.

        ``reply`` is yes, no, key or no_reply (broadcasts that listen for a reply).
        ``reason`` is why a call was not answered: wrong_number, busy,
        not_reachable, no_answer or not_connected.
        """
        return self._client.request(
            "GET",
            f"/api/v1/campaigns/{campaign_id}/call-lines",
            params=_given(
                limit=limit, offset=offset, status=status, interaction=interaction,
                phone=phone, reply=reply, sort=sort, order=order, reason=reason,
            ),
        )

    def list_incoming_calls(
        self,
        campaign_id: str,
        outcome: Optional[str] = None,
        reply: Optional[str] = None,
        phone: Optional[str] = None,
        limit: Optional[int] = None,
        offset: Optional[int] = None,
    ) -> dict:
        """Calls the campaign's contacts made back to you within 7 days.

        Args:
            outcome: answered, not_answered or in_progress.
            reply: yes, no, key or no_reply.
            phone: Digits anywhere in the caller's number.
            limit: Up to 100. 20 when left out; 0 returns the totals alone.

        Returns:
            ``{"summary": {...}, "calls": [...], "total": n, ...}``
        """
        return self._client.request(
            "GET",
            f"/api/v1/campaigns/{campaign_id}/incoming-calls",
            params=_given(outcome=outcome, reply=reply, phone=phone, limit=limit, offset=offset),
        )

    def get_call_line(self, campaign_id: str, line_id: str) -> dict:
        """One contact's call line."""
        return self._client.request(
            "GET", f"/api/v1/campaigns/{campaign_id}/call-lines/{line_id}"
        )

    def export_call_lines(
        self,
        campaign_id: str,
        status: Optional[str] = None,
        interaction: Optional[str] = None,
        phone: Optional[str] = None,
        reply: Optional[str] = None,
        timezone: Optional[str] = None,
        timeout: Optional[float] = None,
        reason: Optional[str] = None,
    ) -> str:
        """Every matching call line as CSV text. No time limit unless you pass one."""
        return self._client.request(
            "GET",
            f"/api/v1/campaigns/{campaign_id}/call-lines/export",
            params=_given(
                status=status, interaction=interaction, phone=phone, reply=reply,
                timezone=timezone, reason=reason,
            ),
            response_type="text",
            timeout=timeout,
        )

    def rerun_preview(
        self,
        campaign_id: str,
        filter: Optional[str] = None,
        max_short_seconds: Optional[float] = None,
    ) -> dict:
        """Preview which lines would be included in a selective re-run."""
        params = {}
        if filter:
            params["filter"] = filter
        if max_short_seconds is not None:
            params["max_short_seconds"] = max_short_seconds
        return self._client.request(
            "GET",
            f"/api/v1/campaigns/{campaign_id}/rerun-preview",
            params=params or None,
        )

    def rerun(
        self,
        campaign_id: str,
        filter: str = "not_meaningfully_completed",
        max_short_seconds: Optional[float] = None,
        name: Optional[str] = None,
        start_immediately: bool = True,
        **options: Any,
    ) -> Campaign:
        """Create a new campaign from filtered lines of an existing one.

        ``filter``: not_meaningfully_completed, not_picked, short_answered, failed,
        all; for broadcasts that listen for a reply also replied_interested,
        replied_yes, pressed_key, replied_no and no_reply.
        ``options``: phone_numbers, agent_id, phone_number_ids, keep_broadcast.
        """
        body: dict = {
            "filter": filter,
            "start_immediately": start_immediately,
            **options,
        }
        if max_short_seconds is not None:
            body["max_short_seconds"] = max_short_seconds
        if name:
            body["name"] = name
        response = self._client.request(
            "POST",
            f"/api/v1/campaigns/{campaign_id}/rerun",
            json=body,
        )
        return Campaign(**(response.get("campaign") or response))

    def stage_rerun(self, campaign_id: str, filter: Optional[str] = None, **options: Any) -> dict:
        """Stage a re-run's contacts for a new campaign instead of calling them."""
        return self._client.request(
            "POST",
            f"/api/v1/campaigns/{campaign_id}/rerun-stage",
            json=_given(filter=filter, **options) or {},
        )

    def preview_contacts(
        self,
        file: Union[BinaryIO, bytes, tuple],
        filename: str = "contacts.csv",
        mode: Optional[str] = None,
    ) -> dict:
        """Read a CSV/XLSX list. Pass its ``upload_id`` to ``create(contacts_upload_id=...)``."""
        part = file
        if not isinstance(file, tuple):
            part = (getattr(file, "name", None) or filename, file)
        return self._client.request(
            "POST",
            "/api/v1/campaigns/contacts/preview",
            files={"file": part},
            data=_given(mode=mode),
            timeout=120,
        )

    def list_contact_lists(self, limit: Optional[int] = None) -> List[dict]:
        """Lists already used on this account, to call again without uploading."""
        response = self._client.request(
            "GET", "/api/v1/campaigns/contacts/history", params=_given(limit=limit)
        )
        return response.get("lists") or []

    def reuse_contacts(self, campaign_id: str, mode: Optional[str] = None) -> dict:
        """Stage an earlier campaign's contacts for a new one."""
        return self._client.request(
            "POST",
            "/api/v1/campaigns/contacts/from-campaign",
            json=_given(campaign_id=campaign_id, mode=mode),
            timeout=120,
        )

    def upload_broadcast_recording(self, pcm: bytes) -> dict:
        """Store your own voice for a broadcast (raw 24 kHz mono 16-bit audio).

        Pass the returned key as ``broadcast={"recording_pcm_key": ...}``.
        """
        return self._client.request(
            "POST",
            "/api/v1/campaigns/broadcast-recordings",
            content=pcm,
            headers={"Content-Type": "application/octet-stream"},
        )
