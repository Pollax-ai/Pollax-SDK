import io
import json
from datetime import datetime, timedelta, timezone

import httpx
import pytest

import pollax
from pollax import Pollax, PollaxError
from pollax.resources.knowledge import _filename

NOW = "2026-12-21T10:00:00.000Z"


@pytest.fixture
def api():
    """A client whose requests are answered from ``replies`` and kept in ``seen``."""
    client = Pollax(api_key="sk_test")
    client.replies, client.seen = {}, []

    def answer(request):
        request.read()
        client.seen.append(request)
        reply = client.replies.get(f"{request.method} {request.url.path}")
        if reply is None:
            return httpx.Response(404, json={"error": "No such route"})
        if isinstance(reply, httpx.Response):
            return reply
        return httpx.Response(200, text=reply) if isinstance(reply, str) else httpx.Response(200, json=reply)

    client.client = httpx.Client(
        base_url="https://api.test", headers=client.client.headers, transport=httpx.MockTransport(answer)
    )
    return client


def sent(api, i=0):
    return json.loads(api.seen[i].content)


# What the agent list returns: no prompt, and Pollax's own provider names.
LISTED_AGENT = {
    "id": "a1", "name": "Asha", "description": None, "provider": "pollax", "model": "gemini-live",
    "voice_provider": None, "voice_id": "Kore", "stt_provider": "pollax", "tts_provider": "pollax",
    "is_active": True, "tenant_id": "t1", "created_at": NOW, "updated_at": NOW,
    "reply_language": "te-IN", "calls_count": 3, "success_rate": "66.7", "avg_duration": "1:20",
}


def test_says_which_sdk_version_is_calling(api):
    assert api.client.headers["user-agent"] == f"Pollax-SDK-Python/{pollax.__version__}"


def test_lists_agents_as_the_server_sends_them(api):
    api.replies["GET /api/v1/agents"] = [LISTED_AGENT]
    agent = api.agents.list()[0]
    assert (agent.name, agent.provider, agent.system_prompt) == ("Asha", "pollax", None)
    assert agent.reply_language == "te-IN"


def test_creates_an_agent_on_pollax_voice(api):
    api.replies["POST /api/v1/agents"] = {**LISTED_AGENT, "system_prompt": "You help parents."}
    agent = api.agents.create(
        name="Asha", system_prompt="You help parents.", provider="pollax",
        language="te-IN", welcome_message="Namaste", enable_call_recording=True,
    )
    assert agent.id == "a1"
    assert sent(api) == {
        "name": "Asha", "system_prompt": "You help parents.", "provider": "pollax",
        "language": "te-IN", "welcome_message": "Namaste", "enable_call_recording": True,
    }


def test_leaves_the_provider_to_the_server_when_none_is_given(api):
    api.replies["POST /api/v1/agents"] = LISTED_AGENT
    api.agents.create(name="Asha", system_prompt="Hi")
    assert sent(api) == {"name": "Asha", "system_prompt": "Hi"}


@pytest.mark.parametrize("status", ["transferred", "in-progress", "canceled", "completed"])
def test_lists_calls_no_agent_answered(api, status):
    api.replies["GET /api/v1/calls"] = {
        "data": [{
            "id": "x", "call_sid": "s1", "agent_id": None, "to_number": "+911", "from_number": "+912",
            "status": status, "direction": "inbound", "duration": 4, "created_at": NOW, "transferred": True,
        }],
        "pagination": {"total": 1, "page": 1, "pageSize": 50, "totalPages": 1},
    }
    call = api.calls.list()[0]
    assert (call.status, call.agent_id, call.transferred) == (status, None, True)


def test_transfer_sends_the_name_the_api_reads(api):
    api.replies["POST /api/v1/calls/s1/transfer"] = {"success": True, "destination": {"number": "+911"}}
    assert api.calls.transfer("s1", "+911")["success"] is True
    assert sent(api) == {"to_external_number": "+911"}
    api.calls.transfer("s1", to_agent_id="h1", reason="fees", transfer_type="warm")
    assert sent(api, 1) == {"to_agent_id": "h1", "reason": "fees", "transfer_type": "warm"}


def test_upload_sends_a_file_to_the_file_address(api):
    api.replies["POST /api/v1/knowledge/upload"] = {"id": "d1", "name": "Fees 2027.pdf", "type": "pdf"}
    assert api.knowledge.upload(name="Fees 2027", file=b"%PDF", doc_type="pdf", agent_id="a1").id == "d1"
    assert b'name="file"; filename="Fees 2027.pdf"' in api.seen[0].content
    assert b'name="agent_id"' in api.seen[0].content


def test_upload_takes_the_ending_from_the_open_file(api):
    api.replies["POST /api/v1/knowledge/upload"] = {"id": "d1"}
    scan = io.BytesIO(b"x")
    scan.name = "/tmp/scan-01.docx"
    api.knowledge.upload(name="Fees", file=scan)
    api.knowledge.upload(name="fees.PDF", file=b"x", doc_type="pdf")
    assert b'filename="Fees.docx"' in api.seen[0].content
    assert b'filename="fees.PDF"' in api.seen[1].content


def test_upload_sends_a_web_address_or_text_where_each_belongs(api):
    api.replies["POST /api/v1/knowledge/url"] = {"id": "d1"}
    api.replies["POST /api/v1/knowledge"] = {"id": "d2"}
    api.knowledge.upload(name="Fees", url="https://school.example/fees")
    api.knowledge.upload(name="Fees", content="Annual fee is 45,000.")
    assert sent(api) == {"url": "https://school.example/fees", "name": "Fees"}
    assert sent(api, 1) == {"name": "Fees", "content": "Annual fee is 45,000.", "type": "txt"}
    with pytest.raises(ValueError, match="file, content or url"):
        api.knowledge.upload(name="Fees")


def test_filters_totals_and_exports_the_same_calls(api):
    api.replies["GET /api/v1/calls"] = {"data": [], "pagination": {}}
    api.replies["GET /api/v1/calls/stats/summary"] = {"total_calls": 0}
    api.replies["GET /api/v1/calls/export"] = "Date,Phone\n"
    midnight = datetime(2026, 12, 21, tzinfo=timezone(timedelta(hours=5, minutes=30)))
    filters = {"campaign_id": "c1", "created_from": midnight, "duration_min": 10, "transferred": True, "is_callback": False}
    api.calls.list(**filters, sort_by="duration", sort_dir="desc")
    api.calls.stats_summary(**filters)
    assert api.calls.export(**filters, timezone="Asia/Kolkata") == "Date,Phone\n"
    want = {
        "campaign_id": "c1", "created_from": "2026-12-21T00:00:00+05:30",
        "duration_min": "10", "transferred": "true", "is_callback": "false",
    }
    assert want.items() <= dict(api.seen[0].url.params).items()
    assert dict(api.seen[1].url.params) == want
    assert dict(api.seen[2].url.params) == {**want, "timezone": "Asia/Kolkata"}


def test_starts_a_broadcast_call_without_an_agent(api):
    api.replies["POST /api/v1/calls"] = {
        "call_sid": "s1", "agent_id": "a1", "to_number": "+911", "status": "initiated",
        "direction": "outbound", "created_at": NOW, "livemode": False,
    }
    call = api.calls.create(agent_id=None, to_number="+911", broadcast={"message": "School is closed today."})
    assert call.livemode is False
    assert sent(api) == {"to_number": "+911", "metadata": {}, "broadcast": {"message": "School is closed today."}}


def test_lists_the_calls_a_campaigns_contacts_made_back(api):
    page = {"summary": {"total": 1}, "calls": [], "total": 1, "limit": 20, "offset": 0}
    api.replies["GET /api/v1/campaigns/c1/incoming-calls"] = page
    assert api.campaigns.list_incoming_calls("c1", outcome="answered", reply="yes") == page
    assert dict(api.seen[0].url.params) == {"outcome": "answered", "reply": "yes"}


def test_filters_call_lines_by_why_a_call_was_not_answered(api):
    api.replies["GET /api/v1/campaigns/c1/call-lines"] = {"call_lines": [], "total": 0}
    api.replies["GET /api/v1/campaigns/c1/call-lines/export"] = "Phone\n"
    api.campaigns.list_call_lines("c1", reason="not_reachable")
    api.campaigns.export_call_lines("c1", reason="not_reachable")
    assert [dict(r.url.params) for r in api.seen] == [{"reason": "not_reachable"}] * 2


def test_sets_what_a_number_does_with_incoming_calls(api):
    api.replies["GET /api/v1/phone-numbers/incoming-messages"] = [{"campaign_id": "c1", "name": "Admissions"}]
    api.replies["POST /api/v1/phone-numbers/incoming-settings"] = {"updated": 1, "problems": []}
    message = api.phone_numbers.list_incoming_messages()[0]
    result = api.phone_numbers.update_incoming_settings(
        ["n1"], mode="message", message={"campaign_id": message["campaign_id"]}
    )
    assert result["updated"] == 1
    assert sent(api, 1) == {"phone_number_ids": ["n1"], "mode": "message", "message": {"campaign_id": "c1"}}


def test_reads_api_keys_from_the_servers_answer(api):
    api.replies["GET /api/v1/api-keys"] = {
        "apiKeys": [{"id": "k1", "name": "CRM", "key_prefix": "sk_live_ab", "is_active": True, "created_at": NOW}]
    }
    api.replies["POST /api/v1/api-keys"] = {"id": "k2", "name": "CRM", "apiKey": "sk_test_full", "keyPrefix": "sk_test_fu"}
    assert api.api_keys.list()[0].name == "CRM"
    made = api.api_keys.create("CRM", mode="test")
    assert (made["key"], made["key_prefix"]) == ("sk_test_full", "sk_test_fu")
    assert sent(api, 1)["mode"] == "test"


def test_lists_integrations_of_any_type(api):
    api.replies["GET /api/v1/integrations"] = [
        {"id": "i1", "name": "Onesaz", "type": "onesaz", "config": {}, "is_active": True, "tenant_id": "t1"}
    ]
    assert api.integrations.list()[0].type == "onesaz"


def test_shows_the_servers_own_words_when_a_request_fails(api):
    api.replies["GET /api/v1/calls"] = httpx.Response(
        400, json={"error": {"type": "invalid_request", "message": "sort_dir must be asc or desc"}}
    )
    with pytest.raises(PollaxError) as failed:
        api.calls.list(sort_dir="up")
    assert str(failed.value) == "sort_dir must be asc or desc"


def test_reads_dashboard_stats_with_number_rates(api):
    api.replies["GET /api/v1/analytics/stats"] = {
        "period": "7d", "total_calls": 3, "active_agents": 1, "success_rate": 33.3, "avg_duration": 40,
        "calls_by_status": {"completed": 1}, "transfer_rate": 0,
    }
    stats = api.analytics.get_stats()
    assert (stats.success_rate, stats.avg_duration, stats.period) == (33.3, 40, "7d")


def test_plays_a_message_without_naming_an_agent(api):
    api.replies["POST /api/v1/calls"] = {"call_sid": "s1", "status": "initiated", "to_number": "+919000000001", "agent_id": None}
    api.calls.create(to_number="+919000000001", broadcast="School is closed today.")
    assert "agent_id" not in sent(api, 0)
    with pytest.raises(ValueError):
        api.calls.create("agent_1")


def test_a_slash_in_a_document_name_is_kept_readable():
    assert _filename("Fees A/B", b"", "pdf") == "Fees A-B.pdf"
