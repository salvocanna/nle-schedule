"""The bundled card is served by the integration and auto-loaded, with a version cache-buster."""

from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

from custom_components.nle_schedule import _async_register_card
from custom_components.nle_schedule.const import CARD_FILE, CARD_URL_BASE

COMPONENT = Path(__file__).parents[1] / "custom_components" / "nle_schedule"


async def test_registers_static_path_and_js(hass):
    hass.http = MagicMock(async_register_static_paths=AsyncMock())
    hass.config.components.add("frontend")
    with patch("homeassistant.components.frontend.add_extra_js_url") as add_js:
        await _async_register_card(hass)
    (cfg,) = hass.http.async_register_static_paths.call_args.args[0]
    assert cfg.url_path == CARD_URL_BASE and Path(cfg.path) == COMPONENT / "frontend"
    version = json.loads((COMPONENT / "manifest.json").read_text())["version"]
    add_js.assert_called_once_with(hass, f"{CARD_URL_BASE}/{CARD_FILE}?v={version}")


async def test_bundle_is_built_and_committed():
    assert (COMPONENT / "frontend" / CARD_FILE).is_file()
    assert list((COMPONENT / "frontend" / "chunks").glob("editor-*.js"))


async def test_no_http_is_a_noop(hass):
    hass.http = None
    await _async_register_card(hass)
