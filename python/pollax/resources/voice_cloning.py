"""Voice cloning resource"""

from typing import Any, List, Optional, TYPE_CHECKING, BinaryIO
from ..models import VoiceProfile

if TYPE_CHECKING:
    from ..client import Pollax


class VoiceCloningResource:
    """Voice Cloning API resource"""

    def __init__(self, client: "Pollax"):
        self._client = client

    def create(
        self,
        name: str,
        audio_files: List[BinaryIO],
        description: Optional[str] = None,
        provider: Optional[str] = None,
        gender: Optional[str] = None,
        consent_file: Optional[BinaryIO] = None,
        **fields: Any,
    ) -> VoiceProfile:
        """Clone a voice from one recording (the first file).

        Voices for live AI calls also need a recorded consent: pass
        ``consent_file`` and ``consent_confirmed=True``.
        """
        files = {"audio_file": audio_files[0]}
        if consent_file:
            files["consent_file"] = consent_file
        values = {
            "name": name, "description": description, "provider": provider, "gender": gender, **fields,
        }
        data = {
            k: str(v).lower() if isinstance(v, bool) else v
            for k, v in values.items() if v is not None
        }
        response = self._client.request(
            "POST", "/api/v1/voice-cloning/clone", files=files, data=data, timeout=180
        )
        return VoiceProfile(**response)

    def list(self) -> List[VoiceProfile]:
        """The account's cloned voices."""
        response = self._client.request("GET", "/api/v1/voice-cloning/list")
        items = response if isinstance(response, list) else (response.get("voices") or [])
        return [VoiceProfile(**item) for item in items]

    def providers(self) -> dict:
        """Which voice services this account can clone with."""
        return self._client.request("GET", "/api/v1/voice-cloning/providers")

    def retrieve(self, voice_id: str) -> VoiceProfile:
        """One cloned voice."""
        return VoiceProfile(**self._client.request("GET", f"/api/v1/voice-cloning/voices/{voice_id}"))

    def update(self, voice_id: str, gender: str) -> VoiceProfile:
        """Set the voice's gender, so agents using it refer to themselves correctly."""
        return VoiceProfile(
            **self._client.request(
                "PATCH", f"/api/v1/voice-cloning/voices/{voice_id}", json={"gender": gender}
            )
        )

    def delete(self, voice_id: str) -> dict:
        """Delete a cloned voice."""
        return self._client.request("DELETE", f"/api/v1/voice-cloning/voices/{voice_id}")
