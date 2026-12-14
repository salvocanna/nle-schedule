"""NLE Schedule: view (and, only when enabled, write) a No Longer Evil thermostat's schedule."""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .api import NLEScheduleClient
from .const import CARD_FILE, CARD_URL_BASE, CONF_API_KEY, CONF_DAY_ZERO, CONF_FIRST_DAY, DOMAIN, LEGACY_WEEK_START
from .coordinator import NLEScheduleCoordinator
from .services import async_register_services
from .writer import ScheduleWriter, backup_store

_LOGGER = logging.getLogger(__name__)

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


async def async_migrate_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """1.1 -> 1.2: split ``week_start`` into ``day_zero`` and ``first_day``.

    The old option set both what day key "0" means and the display order, so
    both new options take its value: the entry behaves exactly as before.
    """
    if entry.version > 1:
        return False
    if entry.minor_version < 2:
        options = dict(entry.options)
        legacy = options.pop(LEGACY_WEEK_START, None)
        if legacy is not None:
            options.setdefault(CONF_DAY_ZERO, legacy)
            options.setdefault(CONF_FIRST_DAY, legacy)
        hass.config_entries.async_update_entry(entry, options=options, minor_version=2)
        _LOGGER.debug("Migrated config entry to 1.2 (week_start=%s)", legacy)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: NLEScheduleConfigEntry) -> bool:
    client = NLEScheduleClient(async_get_clientsession(hass), entry.data[CONF_API_KEY])
    coordinator = NLEScheduleCoordinator(hass, entry, client)
    coordinator.writer = ScheduleWriter(hass, entry, client, coordinator.device_id)
    # Raises ConfigEntryNotReady (retried) or ConfigEntryAuthFailed (reauth).
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    async_register_services(hass)
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: NLEScheduleConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


async def async_remove_entry(hass: HomeAssistant, entry: NLEScheduleConfigEntry) -> None:
    """Delete this entry's schedule backups with it."""
    await backup_store(hass, entry.entry_id).async_remove()


async def _async_reload(hass: HomeAssistant, entry: NLEScheduleConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)
