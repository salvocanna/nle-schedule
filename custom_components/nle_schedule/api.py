"""Minimal read-only client for NLE's hosted schedule API.

Only GET is implemented. The key goes in one header to one fixed https host
and is never logged.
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
    """GET-only client."""

    def __init__(self, session: aiohttp.ClientSession, api_key: str) -> None:
        self._session = session
        self._api_key = api_key

    async def _get(self, path: str) -> dict[str, Any]:
        try:
            async with self._session.get(
                f"{API_BASE}{path}",
                headers={"Authorization": f"Bearer {self._api_key}"},
                timeout=TIMEOUT,
            ) as resp:
                if resp.status == 401:
                    raise NLEAuthError("API key rejected")
                if resp.status == 429:
                    raise NLERateLimitError("Rate limit reached")
                if resp.status >= 400:
                    raise NLEApiError(f"HTTP {resp.status}")
                data = await resp.json()
        except (aiohttp.ClientError, TimeoutError) as err:
            raise NLEConnectionError(type(err).__name__) from err
        if not isinstance(data, dict):
            raise NLEApiError("Unexpected response shape")
        return data

    async def get_devices(self) -> list[dict[str, Any]]:
        """List devices: [{id, serial, name, ...}]."""
        return list((await self._get("/devices")).get("devices") or [])

    async def get_schedule(self, device_id: str) -> dict[str, Any]:
        """Return the full GET response: {device, schedule}."""
        return await self._get(f"/thermostat/{quote(device_id, safe='')}/schedule")
