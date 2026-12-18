"""Analytics resource"""

from typing import TYPE_CHECKING
from ..models import DashboardStats

if TYPE_CHECKING:
    from ..client import Pollax


class AnalyticsResource:
    """Analytics API resource"""

    def __init__(self, client: "Pollax"):
        self._client = client

    def get_stats(self) -> DashboardStats:
        """Get dashboard statistics."""
        response = self._client.request("GET", "/api/v1/analytics/stats")
        return DashboardStats(**response)

    def get_call_volume(self, period: str = "7d") -> dict:
        """Get call volume over time."""
        return self._client.request("GET", "/api/v1/analytics/call-volume", params={"period": period})

    def get_number_health(self, **window) -> dict:
        """How each caller number is being answered, with its spam signal."""
        return self._get("number-health", window)

    def get_delivery_diagnostics(self, **window) -> dict:
        """Why calls did not connect, for the account or one ``campaign_id``."""
        return self._get("delivery-diagnostics", window)

    def get_spend(self, **window) -> dict:
        """Spend over time."""
        return self._get("spend", window)

    def get_top_agents(self, **window) -> dict:
        """The busiest agents."""
        return self._get("top-agents", window)

    def get_concurrent_usage(self) -> dict:
        """Calls in progress now, against the account's limit."""
        return self._get("concurrent-usage", {})

    def _get(self, path: str, window: dict) -> dict:
        # ``period`` ("24h", "7d", "30d") or ``from_``/``to``: from is a Python keyword.
        params = {k.rstrip("_"): v for k, v in window.items()}
        return self._client.request("GET", f"/api/v1/analytics/{path}", params=params or None)
