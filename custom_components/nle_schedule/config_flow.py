"""Config flow: API key, then device. Options: day mapping, display order, writes (off)."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.selector import (
    BooleanSelector,
    SelectOptionDict,
    SelectSelector,
    SelectSelectorConfig,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
)

from .api import NLEAuthError, NLEError, NLEScheduleClient
from .const import CONF_ALLOW_WRITES, CONF_API_KEY, CONF_DAY_ZERO, CONF_DEVICE_ID, CONF_FIRST_DAY, DOMAIN
from .schedule_tools import MONDAY, SUNDAY

KEY_SCHEMA = vol.Schema(
    {vol.Required(CONF_API_KEY): TextSelector(TextSelectorConfig(type=TextSelectorType.PASSWORD))}
)


async def _list_devices(hass, api_key: str) -> tuple[list[dict[str, Any]] | None, str | None]:
    client = NLEScheduleClient(async_get_clientsession(hass), api_key)
    try:
        devices = await client.get_devices()
    except NLEAuthError:
        return None, "invalid_auth"
    except NLEError:
        return None, "cannot_connect"
    if not devices:
        return None, "no_devices"
    return devices, None


class NLEScheduleConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1
    # 1.2: the single week_start option became day_zero (API fact) + first_day (display).
    MINOR_VERSION = 2

    def __init__(self) -> None:
        self._api_key: str | None = None
        self._devices: list[dict[str, Any]] = []

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            devices, error = await _list_devices(self.hass, user_input[CONF_API_KEY])
            if error:
                errors["base"] = error
            else:
                self._api_key = user_input[CONF_API_KEY]
                self._devices = devices or []
                if len(self._devices) == 1:
                    return await self._create(self._devices[0])
                return await self.async_step_device()
        return self.async_show_form(step_id="user", data_schema=KEY_SCHEMA, errors=errors)

    async def async_step_device(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            device = next(d for d in self._devices if d.get("id") == user_input[CONF_DEVICE_ID])
            return await self._create(device)
        options = [
            SelectOptionDict(value=d["id"], label=d.get("name") or d["id"]) for d in self._devices
        ]
        return self.async_show_form(
            step_id="device",
            data_schema=vol.Schema(
                {vol.Required(CONF_DEVICE_ID): SelectSelector(SelectSelectorConfig(options=options))}
            ),
        )

    async def _create(self, device: dict[str, Any]) -> ConfigFlowResult:
        # Unique per device; nothing derived from the key.
        await self.async_set_unique_id(device["id"])
        self._abort_if_unique_id_configured()
        return self.async_create_entry(
            title=device.get("name") or "Thermostat",
            data={CONF_API_KEY: self._api_key, CONF_DEVICE_ID: device["id"]},
        )

    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        entry = self._get_reauth_entry()
        if user_input is not None:
            devices, error = await _list_devices(self.hass, user_input[CONF_API_KEY])
            if error:
                errors["base"] = error
            elif not any(d.get("id") == entry.data[CONF_DEVICE_ID] for d in devices or []):
                errors["base"] = "device_missing"
            else:
                return self.async_update_reload_and_abort(
                    entry, data_updates={CONF_API_KEY: user_input[CONF_API_KEY]}
                )
        return self.async_show_form(step_id="reauth_confirm", data_schema=KEY_SCHEMA, errors=errors)

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return NLEScheduleOptionsFlow()


class NLEScheduleOptionsFlow(OptionsFlow):
    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(data=user_input)
        options = self.config_entry.options
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_DAY_ZERO, default=options.get(CONF_DAY_ZERO, MONDAY)): SelectSelector(
                        SelectSelectorConfig(options=[MONDAY, SUNDAY], translation_key=CONF_DAY_ZERO)
                    ),
                    vol.Required(CONF_FIRST_DAY, default=options.get(CONF_FIRST_DAY, MONDAY)): SelectSelector(
                        SelectSelectorConfig(options=[MONDAY, SUNDAY], translation_key=CONF_FIRST_DAY)
                    ),
                    vol.Required(CONF_ALLOW_WRITES, default=options.get(CONF_ALLOW_WRITES, False)): BooleanSelector(),
                }
            ),
        )
