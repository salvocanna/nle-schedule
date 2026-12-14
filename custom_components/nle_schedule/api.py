"""Minimal client for NLE's hosted schedule API.

Reads with GET. The one write, ``put_schedule``, sends bytes it is given
verbatim and is called only from ``writer.py``, behind every guard there. The
key goes in one header to one fixed https host and is never logged.
"""

from __future__ import annotations

from typing import Any
from urllib.parse import quote

import aiohttp

from .const import API_BASE

TIMEOUT = aiohttp.ClientTimeout(total=30)


class NLEError(Exception):
    """Base error."""


class NLEAuthError(NLEError):
    """401: key invalid or revoked."""


class NLERateLimitError(NLEError):
    """429."""


class NLEConnectionError(NLEError):
    """Network failure or timeout."""


class NLEApiError(NLEError):
    """Any other non-success answer."""


class NLEScheduleClient:
    """GET client with one guarded write (see writer.py)."""

    def __init__(self, session: aiohttp.ClientSession, api_key: str) -> None:
        self._session = session
        self._api_key = api_key

    async def _request(self, method: str, path: str, body: bytes | None = None) -> Any:
        headers = {"Authorization": f"Bearer {self._api_key}"}
        if body is not None:
            headers["Content-Type"] = "application/json"
        try:
            async with self._session.request(
                method, f"{API_BASE}{path}", data=body, headers=headers, timeout=TIMEOUT
            ) as resp:
                if resp.status == 401:
                    raise NLEAuthError("API key rejected")
                if resp.status == 429:
                    raise NLERateLimitError("Rate limit reached")
                if resp.status >= 400:
                    raise NLEApiError(f"HTTP {resp.status}")
                if method != "GET":
                    return None  # the write is checked by a fresh GET, not by its answer
                return await resp.json()
        except (aiohttp.ClientError, TimeoutError) as err:
            raise NLEConnectionError(type(err).__name__) from err

    async def _get(self, path: str) -> dict[str, Any]:
        data = await self._request("GET", path)
        if not isinstance(data, dict):
            raise NLEApiError("Unexpected response shape")
        return data

    async def get_devices(self) -> list[dict[str, Any]]:
        """List devices: [{id, serial, name, ...}]."""
        return list((await self._get("/devices")).get("devices") or [])

    async def get_schedule(self, device_id: str) -> dict[str, Any]:
        """Return the full GET response: {device, schedule}."""
        return await self._get(self.schedule_path(device_id))

    async def put_schedule(self, device_id: str, body: bytes) -> None:
        """Replace the whole schedule with ``body``, sent byte for byte.

        Only ``writer.ScheduleWriter`` calls this, after its checks.
        """
        await self._request("PUT", self.schedule_path(device_id), body)

    @staticmethod
    def schedule_path(device_id: str) -> str:
        return f"/thermostat/{quote(device_id, safe='')}/schedule"
