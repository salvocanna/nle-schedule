"""Minimal client for NLE's hosted schedule API.

Reads with GET. The one write, ``put_schedule``, sends bytes it is given
verbatim and is called only from ``writer.py``, behind every guard there. The
key goes in one header to one fixed https host and is never logged.
"""

from __future__ import annotations

import hashlib
import logging
import re
import time
from typing import Any
from urllib.parse import quote

import aiohttp

from .const import API_BASE

TIMEOUT = aiohttp.ClientTimeout(total=30)
ERROR_BODY_LOGGED = 500  # characters of an error answer worth logging

_LOGGER = logging.getLogger(__name__)
_SECRET_FIELD = re.compile(
    r"""(?i)(["']?(?:authorization|api[_-]?key|access[_-]?token|token|secret|password)["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;}]+)"""
)
_SECRET_VALUE = re.compile(r"(?i)\bbearer\s+[^\s\"',;}]+|\bnle_[A-Za-z0-9_\-]{8,}")


def redact(text: str, *secrets: str) -> str:
    """Remove the given secrets and anything that looks like a key or token."""
    for secret in secrets:
        if secret:
            text = text.replace(secret, "[redacted]")
    text = _SECRET_FIELD.sub(lambda m: m.group(1) + '"[redacted]"', text)
    return _SECRET_VALUE.sub("[redacted]", text)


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
        # Logged: method, path, size, hash, status, time. Never the headers (they hold the key).
        level = logging.DEBUG if method == "GET" else logging.INFO
        size = f", {len(body)} bytes, body sha256 {hashlib.sha256(body).hexdigest()}" if body is not None else ""
        started = time.monotonic()
        try:
            async with self._session.request(
                method, f"{API_BASE}{path}", data=body, headers=headers, timeout=TIMEOUT
            ) as resp:
                elapsed = time.monotonic() - started
                _LOGGER.log(level, "%s %s%s -> HTTP %s in %.2f s", method, path, size, resp.status, elapsed)
                if resp.status >= 400:
                    await self._log_error_body(method, path, resp)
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
            _LOGGER.log(
                logging.WARNING if method != "GET" else logging.DEBUG,
                "%s %s%s failed after %.2f s: %s",
                method, path, size, time.monotonic() - started, type(err).__name__,
            )
            raise NLEConnectionError(type(err).__name__) from err

    async def _log_error_body(self, method: str, path: str, resp: aiohttp.ClientResponse) -> None:
        try:
            text = (await resp.text())[:ERROR_BODY_LOGGED]
        except Exception:  # noqa: BLE001 - logging must not mask the real error
            text = "<unreadable>"
        _LOGGER.log(
            logging.WARNING if method != "GET" else logging.DEBUG,
            "%s %s answered HTTP %s: %s", method, path, resp.status, redact(text, self._api_key) or "<empty>",
        )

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
