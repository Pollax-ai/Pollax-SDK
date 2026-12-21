"""Knowledge resource"""

import os
from typing import List, Optional, TYPE_CHECKING, Union, BinaryIO, Any
from ..models import KnowledgeDocument

if TYPE_CHECKING:
    from ..client import Pollax

_READABLE = {".pdf", ".docx", ".doc", ".txt", ".md"}


def _filename(name: str, file: Any, doc_type: Optional[str]) -> str:
    """The upload address picks its reader by the file's ending, so the name needs one."""
    name = name.replace("/", "-").replace("\\", "-")  # the server drops everything before a slash
    if os.path.splitext(name)[1].lower() in _READABLE:
        return name
    ending = os.path.splitext(str(getattr(file, "name", "")))[1]
    return name + (ending or f".{doc_type or 'txt'}")


class KnowledgeResource:
    """Knowledge Base API resource"""

    def __init__(self, client: "Pollax"):
        self._client = client

    def create(
        self,
        name: str,
        content: str,
        doc_type: str = "txt",
        agent_id: Optional[str] = None,
    ) -> KnowledgeDocument:
        """Create a knowledge document from plain text (JSON body)."""
        data: dict = {"name": name, "content": content, "type": doc_type}
        if agent_id:
            data["agent_id"] = agent_id
        response = self._client.request("POST", "/api/v1/knowledge", json=data)
        return KnowledgeDocument(**response)

    def upload(
        self,
        name: str,
        file: Optional[Union[BinaryIO, bytes]] = None,
        content: Optional[str] = None,
        url: Optional[str] = None,
        doc_type: Optional[str] = None,
        agent_id: Optional[str] = None,
    ) -> KnowledgeDocument:
        """Add a document from a file, a web address or text, whichever you give.

        ``doc_type`` (pdf, docx, txt, md) tells the server how to read a file whose
        name has no ending.
        """
        if file is not None:
            return self.upload_file(file, filename=_filename(name, file, doc_type), agent_id=agent_id)
        if url:
            return self.add_url(url, name=name, agent_id=agent_id)
        if content:
            return self.create(name, content, agent_id=agent_id)
        raise ValueError("knowledge.upload needs a file, content or url")

    def upload_file(
        self,
        file: Union[BinaryIO, bytes, tuple],
        *,
        filename: Optional[str] = None,
        name: Optional[str] = None,
        agent_id: Optional[str] = None,
    ) -> KnowledgeDocument:
        """Upload a file via POST /knowledge/upload."""
        data: dict = {}
        if name:
            data["name"] = name
        if agent_id:
            data["agent_id"] = agent_id

        if isinstance(file, tuple):
            files = {"file": file}
        elif filename:
            files = {"file": (filename, file)}
        else:
            files = {"file": file}

        response = self._client.request(
            "POST",
            "/api/v1/knowledge/upload",
            files=files,
            data=data or None,
        )
        return KnowledgeDocument(**response)

    def add_url(
        self,
        url: str,
        name: Optional[str] = None,
        agent_id: Optional[str] = None,
    ) -> KnowledgeDocument:
        """Ingest knowledge from a public URL."""
        body: dict = {"url": url}
        if name:
            body["name"] = name
        if agent_id:
            body["agent_id"] = agent_id
        response = self._client.request("POST", "/api/v1/knowledge/url", json=body)
        return KnowledgeDocument(**response)

    def stats(self) -> dict:
        """Knowledge base aggregate stats for the account."""
        return self._client.request("GET", "/api/v1/knowledge/stats")

    def list(self) -> List[KnowledgeDocument]:
        """List all knowledge documents."""
        response = self._client.request("GET", "/api/v1/knowledge")
        items = response if isinstance(response, list) else (response.get("data") or [])
        return [KnowledgeDocument(**item) for item in items]

    def retrieve(self, document_id: str) -> KnowledgeDocument:
        """Get a single document by ID (includes readable content when available)."""
        response = self._client.request("GET", f"/api/v1/knowledge/{document_id}")
        return KnowledgeDocument(**response)

    def delete(self, document_id: str) -> dict:
        """Delete a document."""
        return self._client.request("DELETE", f"/api/v1/knowledge/{document_id}")

    def search(self, query: str, limit: int = 5) -> dict:
        """Search the knowledge base."""
        return self._client.request(
            "POST",
            "/api/v1/knowledge/search",
            json={"query": query, "limit": limit},
        )
