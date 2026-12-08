"""NLE Schedule: read-only view of a No Longer Evil thermostat's schedule."""

from __future__ import annotations

from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .api import NLEScheduleClient
from .const import CARD_FILE, CARD_URL_BASE, CONF_API_KEY, DOMAIN
from .coordinator import NLEScheduleCoordinator
from .services import async_register_services

PLATFORMS: list[Platform] = [Platform.CALENDAR, Platform.SENSOR]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

type NLEScheduleConfigEntry = ConfigEntry[NLEScheduleCoordinator]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve and auto-load the bundled card once, however many entries exist."""
    await _async_register_card(hass)
    return True


async def _async_register_card(hass: HomeAssistant) -> None:
    if hass.http is None:  # e.g. a test harness without the http component
        return
    from homeassistant.components.http import StaticPathConfig

    directory = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths([StaticPathConfig(CARD_URL_BASE, str(directory), cache_headers=False)])
    if "frontend" not in hass.config.components:
        return
    from homeassistant.components.frontend import add_extra_js_url

    version = (await async_get_integration(hass, DOMAIN)).version
    add_extra_js_url(hass, f"{CARD_URL_BASE}/{CARD_FILE}?v={version}")


async def async_setup_entry(hass: HomeAssistant, entry: NLEScheduleConfigEntry) -> bool:
    client = NLEScheduleClient(async_get_clientsession(hass), entry.data[CONF_API_KEY])
    coordinator = NLEScheduleCoordinator(hass, entry, client)
    # Raises ConfigEntryNotReady (retried) or ConfigEntryAuthFailed (reauth).
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    async_register_services(hass)
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: NLEScheduleConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def _async_reload(hass: HomeAssistant, entry: NLEScheduleConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)
