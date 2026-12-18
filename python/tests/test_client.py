import httpx
import pytest

from pollax import NotFoundError, Pollax

CAMPAIGN = {"id": "c1", "name": "Admissions", "status": "paused", "stats": {"calls_made": 10}}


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
        return httpx.Response(200, text=reply) if isinstance(reply, str) else httpx.Response(200, json=reply)

    client.client = httpx.Client(
        base_url="https://api.test", headers=client.client.headers, transport=httpx.MockTransport(answer)
    )
    return client


def test_lists_campaigns_from_the_servers_answer(api):
    api.replies["GET /api/v1/campaigns"] = {"campaigns": [CAMPAIGN], "total": 31}
    assert [c.name for c in api.campaigns.list()] == ["Admissions"]
    page = api.campaigns.list_page(limit=1)
    assert page["total"] == 31
    assert api.seen[1].url.params["limit"] == "1"


def test_reads_stats_from_the_campaign(api):
    api.replies["GET /api/v1/campaigns/c1"] = CAMPAIGN
    assert api.campaigns.get_stats("c1") == {"calls_made": 10}


def test_create_sends_json_with_every_setting(api):
    api.replies["POST /api/v1/campaigns"] = CAMPAIGN
    api.campaigns.create(
        name="A", broadcast={"message": "Hi"}, phone_number_ids=["n1", "n2"], concurrent_calls_limit=5
    )
    request = api.seen[0]
    assert request.headers["content-type"] == "application/json"
    assert b'"concurrent_calls_limit":5' in request.content.replace(b": ", b":")


def test_rerun_returns_the_new_campaign(api):
    api.replies["POST /api/v1/campaigns/c1/rerun"] = {
        "campaign": {**CAMPAIGN, "id": "c2"}, "source_campaign_id": "c1", "selected_count": 4,
    }
    assert api.campaigns.rerun("c1", keep_broadcast=False).id == "c2"
    assert b"keep_broadcast" in api.seen[0].content


def test_exports_call_lines_as_text(api):
    api.replies["GET /api/v1/campaigns/c1/call-lines/export"] = "Phone,Status\n"
    assert api.campaigns.export_call_lines("c1", reply="yes") == "Phone,Status\n"
    assert dict(api.seen[0].url.params) == {"reply": "yes"}


def test_uploads_a_list_as_multipart_with_its_boundary(api):
    api.replies["POST /api/v1/campaigns/contacts/preview"] = {"upload_id": "u1"}
    assert api.campaigns.preview_contacts(b"phone\n+911\n", mode="custom")["upload_id"] == "u1"
    request = api.seen[0]
    assert request.headers["content-type"].startswith("multipart/form-data; boundary=")
    assert b'name="file"; filename="contacts.csv"' in request.content


def test_clones_a_voice_at_the_real_address(api):
    api.replies["POST /api/v1/voice-cloning/clone"] = {"id": "v1", "name": "P", "provider": "pollax"}
    voice = api.voice_cloning.create("P", [b"abc"], consent_file=b"yes", consent_confirmed=True)
    assert voice.id == "v1"
    assert b'name="audio_file"' in api.seen[0].content
    assert b"\r\n\r\ntrue" in api.seen[0].content


def test_reads_the_transcript_from_the_call(api):
    api.replies["GET /api/v1/calls/s1"] = {"transcript": [{"role": "agent", "text": "Hello"}]}
    assert api.calls.get_transcript("s1")["transcript"] == "agent: Hello"


def test_analytics_window_accepts_from(api):
    api.replies["GET /api/v1/analytics/number-health"] = {"numbers": []}
    api.analytics.get_number_health(from_="2026-12-01", to="2026-12-18")
    assert dict(api.seen[0].url.params) == {"from": "2026-12-01", "to": "2026-12-18"}


def test_text_request_errors_keep_the_servers_message(api):
    with pytest.raises(NotFoundError, match="No such route"):
        api.campaigns.export_call_lines("c1")
