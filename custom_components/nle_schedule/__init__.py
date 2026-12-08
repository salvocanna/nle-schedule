"""NLE Schedule: read-only view of a No Longer Evil thermostat's schedule."""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import NLEScheduleClient
from .const import CONF_API_KEY
from .coordinator import NLEScheduleCoordinator
from .services import async_register_services

PLATFORMS: list[Platform] = [Platform.CALENDAR, Platform.SENSOR]

type NLEScheduleConfigEntry = ConfigEntry[NLEScheduleCoordinator]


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
