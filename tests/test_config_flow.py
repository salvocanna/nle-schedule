"""Config flow tests."""

from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType

from custom_components.nle_schedule.const import DOMAIN

from .common import BASE, DEVICE_ID, FAKE_KEY, mock_api


async def test_single_device_creates_entry(hass, aioclient_mock):
    mock_api(aioclient_mock)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"api_key": FAKE_KEY})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["title"] == "Living Room"
    assert result["data"] == {"api_key": FAKE_KEY, "device_id": DEVICE_ID}
    assert result["result"].unique_id == DEVICE_ID  # nothing from the key


async def test_bad_key_shows_error(hass, aioclient_mock):
    aioclient_mock.get(f"{BASE}/devices", status=401)
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"api_key": FAKE_KEY})
    assert result["errors"] == {"base": "invalid_auth"}


async def test_no_devices(hass, aioclient_mock):
    aioclient_mock.get(f"{BASE}/devices", json={"devices": []})
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"api_key": FAKE_KEY})
    assert result["errors"] == {"base": "no_devices"}
