"""Constants for NLE Schedule."""

from datetime import timedelta
from typing import Final

DOMAIN: Final = "nle_schedule"

# Fixed on purpose: the key must only ever be sent to NLE's hosted API.
API_BASE: Final = "https://nolongerevil.com/api/v1"

CONF_API_KEY: Final = "api_key"
CONF_DEVICE_ID: Final = "device_id"
CONF_WEEK_START: Final = "week_start"

SCAN_INTERVAL: Final = timedelta(minutes=5)
