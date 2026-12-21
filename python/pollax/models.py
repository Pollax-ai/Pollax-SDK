"""Pydantic models for Pollax API.

These describe answers, so they accept what they do not know: a request has
already done its work by the time its answer is read, and failing then would
make the caller send it again.
"""

from datetime import datetime
from typing import Any, Dict, List, Optional, Union
from pydantic import BaseModel, ConfigDict, Field


class Agent(BaseModel):
    """AI Agent model"""

    model_config = ConfigDict(extra="allow")

    id: str
    name: str
    description: Optional[str] = None
    #: Left out by ``agents.list``. Use ``agents.retrieve`` to read it.
    system_prompt: Optional[str] = None
    provider: Optional[str] = None
    model: Optional[str] = None
    voice_provider: Optional[str] = None
    voice_id: Optional[str] = None
    stt_provider: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    is_active: Optional[bool] = True
    tenant_id: Optional[str] = None
    config: Optional[Dict[str, Any]] = None
    knowledge_base_ids: Optional[List[str]] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    calls_count: Optional[int] = None
    success_rate: Optional[str] = None
    avg_duration: Optional[str] = None


# Call lifecycle status: initiated, ringing, in_progress, completed, failed,
# busy, no_answer, voicemail, transferred or canceled.
CallStatus = str


class Call(BaseModel):
    """Voice call model"""

    model_config = ConfigDict(extra="allow")

    call_sid: str
    #: None when no agent took the call, such as a number that plays a message.
    agent_id: Optional[str] = None
    to_number: Optional[str] = None
    from_number: Optional[str] = None
    status: Optional[CallStatus] = None
    direction: Optional[str] = None
    duration: Optional[int] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    recording_url: Optional[str] = None
    transcript: Optional[Any] = None
    metadata: Optional[Dict[str, Any]] = None
    created_at: Optional[datetime] = None
    agent_name: Optional[str] = None
    #: False for a simulated call made with a ``sk_test_`` key.
    livemode: Optional[bool] = None


class Contact(BaseModel):
    """Campaign contact model"""

    model_config = ConfigDict(extra="allow")

    name: Optional[str] = None
    phone: Optional[str] = None
    phone_number: Optional[str] = None
    email: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None


class Campaign(BaseModel):
    """Campaign model"""

    model_config = ConfigDict(extra="allow")

    id: str
    name: str
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    status: Optional[str] = None
    scheduled_time: Optional[datetime] = None
    contacts: List[Contact] = Field(default_factory=list)
    total_contacts: int = 0
    completed_calls: int = 0
    successful_calls: int = 0
    failed_calls: int = 0
    tenant_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class KnowledgeDocument(BaseModel):
    """Knowledge base document model"""

    model_config = ConfigDict(extra="allow")

    id: str
    name: Optional[str] = None
    type: Optional[str] = None
    content: Optional[str] = None
    url: Optional[str] = None
    chunks_count: int = 0
    status: Optional[str] = None
    tenant_id: Optional[str] = None
    created_at: Optional[datetime] = None
    agent_id: Optional[str] = None


class DashboardStats(BaseModel):
    """Dashboard statistics model. Rates are percentages, durations are seconds."""

    model_config = ConfigDict(extra="allow")

    total_calls: int
    active_agents: int
    success_rate: Union[float, str, None] = None
    avg_duration: Union[float, str, None] = None
    calls_by_status: Dict[str, int] = {}


class Integration(BaseModel):
    """Integration model"""

    model_config = ConfigDict(extra="allow")

    id: str
    name: str
    type: str
    config: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = True
    tenant_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class PhoneNumber(BaseModel):
    """Phone number model"""

    model_config = ConfigDict(extra="allow")

    id: str
    phone_number: str
    country_code: Optional[str] = None
    capabilities: Optional[Dict[str, bool]] = None
    is_active: Optional[bool] = True
    tenant_id: Optional[str] = None
    created_at: Optional[datetime] = None
    agent_id: Optional[str] = None
    auto_renew: Optional[bool] = None
    status: Optional[str] = None


class ApiKey(BaseModel):
    """API key model"""

    model_config = ConfigDict(extra="allow")

    id: str
    name: str
    key_prefix: str
    last_used_at: Optional[datetime] = None
    is_active: bool
    created_at: datetime


class VoiceProfile(BaseModel):
    """Voice cloning profile model"""

    model_config = ConfigDict(extra="allow")

    id: str
    name: str
    description: Optional[str] = None
    voice_id: Optional[str] = None
    provider: Optional[str] = None
    gender: Optional[str] = None
    status: Optional[str] = None
    tenant_id: Optional[str] = None
    created_at: Optional[datetime] = None
