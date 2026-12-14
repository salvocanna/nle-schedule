"""Constants for NLE Schedule."""

from datetime import timedelta
from typing import Final

DOMAIN: Final = "nle_schedule"

# Fixed on purpose: the key must only ever be sent to NLE's hosted API.
API_BASE: Final = "https://nolongerevil.com/api/v1"

CONF_API_KEY: Final = "api_key"
CONF_DEVICE_ID: Final = "device_id"
# Which weekday the API's day key "0" is: a fact about the data, not a preference.
# Live data says Monday (see docs/SCHEDULE_PLAN.md); kept as an option only so an
# entry migrated from a "sunday" setting keeps working as before.
CONF_DAY_ZERO: Final = "day_zero"
# First day of the week on screen. Changes display order only, never a day key.
CONF_FIRST_DAY: Final = "first_day"
# Pre-0.5 option that set both of the above at once (migrated away).
LEGACY_WEEK_START: Final = "week_start"

# Schedule writes: off unless the user turns this option on.
CONF_ALLOW_WRITES: Final = "allow_writes"
WRITE_TOKEN_TTL: Final = timedelta(minutes=10)
MIN_WRITE_INTERVAL: Final = timedelta(seconds=15)  # the device keeps only the last of two pushes within 15 s
BACKUPS_KEPT: Final = 10

SCAN_INTERVAL: Final = timedelta(minutes=5)

# The bundled Lovelace card, served by the integration itself (no resource/YAML step).
CARD_URL_BASE: Final = "/nle_schedule_static"
CARD_FILE: Final = "nle-schedule-card.js"
