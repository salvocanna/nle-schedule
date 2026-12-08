"""Shared fixtures data. Fake key and IDs only."""

import json

BASE = "https://nolongerevil.com/api/v1"
DEVICE_ID = "11111111-2222-3333-4444-555555555555"
SERIAL = "02AA01AC000000AB"
FAKE_KEY = "nle_TESTONLY_not_a_real_key_0123456789"

# Documented shape (dict-of-dicts, mixed int/float, continuation filler).
# Read with "0" = Monday: Mon 07:00 21.0, Mon 22:00 17, Tue 06:30 20.0.
SCHEDULE_TEXT = (
    '{"device": {"id": "%s", "serial": "%s", "name": "Living Room"},'
    ' "schedule": {"ver": 2, "days": {'
    '"0": {"0": {"temp": 19.65625, "time": 0, "type": "HEAT", "entry_type": "continuation"},'
    ' "1": {"temp": 21.0, "time": 25200, "type": "HEAT", "entry_type": "setpoint"},'
    ' "2": {"temp": 17, "time": 79200, "type": "HEAT", "entry_type": "setpoint"}},'
    '"1": {"0": {"temp": 17, "time": 0, "type": "HEAT", "entry_type": "continuation"},'
    ' "1": {"temp": 20.0, "time": 23400, "type": "HEAT", "entry_type": "setpoint"}},'
    '"2": {}},'
    ' "name": "Current Schedule", "schedule_mode": "HEAT"}}'
) % (DEVICE_ID, SERIAL)
SCHEDULE = json.loads(SCHEDULE_TEXT)["schedule"]
DEVICES = {"devices": [{"id": DEVICE_ID, "serial": SERIAL, "name": "Living Room"}]}


def mock_api(aioclient_mock, schedule_status=200, text=SCHEDULE_TEXT):
    aioclient_mock.get(f"{BASE}/devices", json=DEVICES)
    aioclient_mock.get(
        f"{BASE}/thermostat/{DEVICE_ID}/schedule",
        text=text,
        status=schedule_status,
        headers={"Content-Type": "application/json"},
    )


def non_get_calls(aioclient_mock):
    return [c for c in aioclient_mock.mock_calls if c[0].upper() != "GET"]
