"""Agents resource"""

from typing import Any, List, Optional, TYPE_CHECKING
from ..models import Agent

if TYPE_CHECKING:
    from ..client import Pollax


class AgentsResource:
    """Agents API resource"""

    def __init__(self, client: "Pollax"):
        self._client = client

    def create(
        self,
        name: str,
        system_prompt: str,
        description: Optional[str] = None,
        provider: Optional[str] = None,
        model: Optional[str] = None,
        voice_provider: Optional[str] = None,
        voice_id: Optional[str] = None,
        stt_provider: Optional[str] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        config: Optional[dict] = None,
        *,
        language: Optional[str] = None,
        welcome_message: Optional[str] = None,
        **settings: Any,
    ) -> Agent:
        """
        Create a new AI agent.
        
        Args:
            name: Agent name
            system_prompt: System prompt for the agent
            description: Agent description
            provider: ``pollax`` for Pollax's own voice AI (what the dashboard
                uses), or openai, anthropic, gemini, ollama
            model: Model name
            voice_provider: Voice provider (pollax, elevenlabs, openai, google)
            voice_id: Voice ID
            stt_provider: Speech-to-text provider
            temperature: Model temperature
            max_tokens: Maximum tokens
            config: Additional configuration
            language: The language the agent speaks, such as ``te-IN``
            welcome_message: The first thing the agent says
            **settings: Any other agent setting the API takes, such as
                ``enable_call_recording=True``
        
        Returns:
            Created agent
        
        Example:
            >>> agent = client.agents.create(
            ...     name="Support Agent",
            ...     system_prompt="You are helpful",
            ...     provider="pollax",
            ...     language="en-IN",
            ... )
        """
        data = {
            "name": name,
            "system_prompt": system_prompt,
            "description": description,
            "provider": provider,
            "model": model,
            "voice_provider": voice_provider,
            "voice_id": voice_id,
            "stt_provider": stt_provider,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "config": config,
            "language": language,
            "welcome_message": welcome_message,
            **settings,
        }
        # Remove None values
        data = {k: v for k, v in data.items() if v is not None}

        response = self._client.request("POST", "/api/v1/agents", json=data)
        return Agent(**response)

    def list(
        self,
        is_active: Optional[bool] = None,
        skip: int = 0,
        limit: int = 100,
    ) -> List[Agent]:
        """
        List all agents. ``system_prompt`` is left out; ``retrieve`` returns it.

        Args:
            is_active: Filter by active status
            skip: Number of agents to skip
            limit: Maximum number of agents to return
        
        Returns:
            List of agents
        
        Example:
            >>> agents = client.agents.list(is_active=True)
        """
        params = {"skip": skip, "limit": limit}
        if is_active is not None:
            params["is_active"] = is_active

        response = self._client.request("GET", "/api/v1/agents", params=params)
        return [Agent(**item) for item in response]

    def retrieve(self, agent_id: str) -> Agent:
        """
        Get a single agent by ID.
        
        Args:
            agent_id: Agent ID
        
        Returns:
            Agent
        
        Example:
            >>> agent = client.agents.retrieve("agent_123")
        """
        response = self._client.request("GET", f"/api/v1/agents/{agent_id}")
        return Agent(**response)

    def update(
        self,
        agent_id: str,
        name: Optional[str] = None,
        description: Optional[str] = None,
        system_prompt: Optional[str] = None,
        is_active: Optional[bool] = None,
        **kwargs,
    ) -> Agent:
        """
        Update an agent.
        
        Args:
            agent_id: Agent ID
            name: New agent name
            description: New description
            system_prompt: New system prompt
            is_active: Active status
            **kwargs: Additional fields to update
        
        Returns:
            Updated agent
        
        Example:
            >>> agent = client.agents.update(
            ...     "agent_123",
            ...     name="New Name",
            ...     is_active=False,
            ... )
        """
        data = {
            "name": name,
            "description": description,
            "system_prompt": system_prompt,
            "is_active": is_active,
            **kwargs,
        }
        data = {k: v for k, v in data.items() if v is not None}

        response = self._client.request("PUT", f"/api/v1/agents/{agent_id}", json=data)
        return Agent(**response)

    def set_knowledge_base_ids(self, agent_id: str, knowledge_base_ids: List[str]) -> Agent:
        """Bind knowledge document IDs to an agent."""
        return self.update(agent_id, knowledge_base_ids=knowledge_base_ids)

    def delete(self, agent_id: str) -> dict:
        """
        Delete an agent.
        
        Args:
            agent_id: Agent ID
        
        Returns:
            Success response
        
        Example:
            >>> client.agents.delete("agent_123")
        """
        return self._client.request("DELETE", f"/api/v1/agents/{agent_id}")

    def duplicate(self, agent_id: str) -> Agent:
        """Copy an agent, with its prompt, voice and settings."""
        return Agent(**self._client.request("POST", f"/api/v1/agents/{agent_id}/duplicate"))

    def set_auto_callback(self, agent_id: str, enabled: bool, **limits) -> dict:
        """Let the agent book and place call-backs by itself, or stop it."""
        return self._client.request(
            "PUT", f"/api/v1/agents/{agent_id}/auto-callback", json={"enabled": enabled, **limits}
        )
