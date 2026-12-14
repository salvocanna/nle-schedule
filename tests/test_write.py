"""The guarded write path, against a mocked HTTP layer only (no live calls).

The fake API stores a PUT body verbatim and serves it on the next GET, which
is what a full-replace endpoint does; tests that need otherwise say so.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path
from unittest.mock import patch

import pytest
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.test_util.aiohttp import AiohttpClientMockResponse
import voluptuous as vol

from custom_components.nle_schedule.const import BACKUPS_KEPT, DOMAIN
from custom_components.nle_schedule.schedule_tools import build_put_body, sha256_json

from .common import BASE, DEVICES, DEVICE_ID, FAKE_KEY
from .test_changes import RAW, TEXT

URL = f"{BASE}/thermostat/{DEVICE_ID}/schedule"
RAW_BODY = build_put_body(RAW)
EDIT = [{"op": "set_temp", "day": "0", "key": "10", "temp": 22.4}]


class FakeApi:
    def __init__(self, aioclient_mock, text: str) -> None:
        self.text = text
        self.put_status = 200
        self.store_puts = True
        self.mock = aioclient_mock
        aioclient_mock.get(f"{BASE}/devices", json=DEVICES)
        aioclient_mock.get(URL, side_effect=self._get)
        aioclient_mock.put(URL, side_effect=self._put)

    async def _get(self, method, url, data):
        return AiohttpClientMockResponse(method, url, text=self.text, headers={"Content-Type": "application/json"})

    async def _put(self, method, url, data):
        if self.put_status < 400 and self.store_puts:
            self.text = '{"device": {"id": "%s"}, %s' % (DEVICE_ID, data.decode()[1:])
        return AiohttpClientMockResponse(method, url, status=self.put_status, text=self.put_answer)

    put_answer = "{}"

    def set_schedule_text(self, schedule: dict) -> None:
        self.text = json.dumps({"device": {"id": DEVICE_ID}, "schedule": schedule})

    @property
    def calls(self) -> list[tuple[str, str]]:
        return [(c[0].upper(), str(c[1])) for c in self.mock.mock_calls if str(c[1]) == URL]

    @property
    def puts(self) -> list:
        return [c for c in self.mock.mock_calls if c[0].upper() != "GET"]


@pytest.fixture
async def api(hass: HomeAssistant, aioclient_mock, freezer):
    await hass.config.async_set_time_zone("Europe/London")
    freezer.move_to("2026-12-07 10:40:00+00:00")
    return FakeApi(aioclient_mock, TEXT)


async def _setup(hass, allow_writes: bool | None):
    options = {} if allow_writes is None else {"allow_writes": allow_writes}
    entry = MockConfigEntry(
        domain=DOMAIN, data={"api_key": FAKE_KEY, "device_id": DEVICE_ID}, options=options,
        unique_id=DEVICE_ID, title="Thermostat", version=1, minor_version=2,
    )
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


@pytest.fixture
async def enabled(hass, api):
    return await _setup(hass, True)


async def _call(hass, service, **data):
    return await hass.services.async_call(DOMAIN, service, data, blocking=True, return_response=True)


# --- Off by default ---------------------------------------------------------


@pytest.mark.parametrize("allow", [None, False])
async def test_writes_are_off_by_default(hass, api, allow):
    await _setup(hass, allow)
    r = await _call(hass, "preview_set_schedule", changes=EDIT)
    assert r["writes_enabled"] is False and r["write_token"] is None
    assert r["write_blocked"][0].startswith("schedule writes are off")
    with pytest.raises(ServiceValidationError, match="writes are off"):
        await _call(hass, "set_schedule", write_token="anything")
    assert api.puts == []


async def test_set_schedule_requires_a_token(hass, enabled, api):
    with pytest.raises(vol.Invalid):
        await _call(hass, "set_schedule")
    with pytest.raises(ServiceValidationError, match="Unknown write token"):
        await _call(hass, "set_schedule", write_token="made-up")
    assert api.puts == []


def test_card_never_calls_set_schedule():
    root = Path(__file__).parents[1]
    sources = [*root.joinpath("frontend", "src").rglob("*.ts*"), *root.joinpath("custom_components", DOMAIN, "frontend").rglob("*.js")]
    assert sources
    for path in sources:
        text = path.read_text(encoding="utf-8")
        assert "set_schedule\"" not in text.replace("preview_set_schedule\"", ""), path
        assert "write_token" not in text, path


# --- The write --------------------------------------------------------------


async def test_write_sends_exactly_the_previewed_body(hass, enabled, api, caplog):
    caplog.set_level(logging.DEBUG, logger="custom_components.nle_schedule")
    preview = await _call(hass, "preview_set_schedule", changes=EDIT, base_sha256=sha256_json(RAW))
    assert preview["write_blocked"] == [] and preview["write_token"]
    api.mock.mock_calls.clear()

    r = await _call(hass, "set_schedule", write_token=preview["write_token"])

    # GET (lost-update check), PUT, GET (verify), GET (coordinator refresh).
    assert api.calls == [("GET", URL), ("PUT", URL), ("GET", URL), ("GET", URL)]
    method, url, data, headers = api.puts[0]
    assert method.upper() == "PUT" and str(url) == URL
    assert data == preview["would_send"]["body"].encode()
    assert json.loads(data)["schedule"]["days"]["0"]["10"]["temp"] == 22.5
    assert headers["Content-Type"] == "application/json" and headers["Authorization"] == f"Bearer {FAKE_KEY}"
    assert r["sent"] is True and r["verified"] is True and r["differences_from_sent"] == []
    assert r["changed_entries"] == ["0/10"]
    assert r["differences_from_before"] and all(d.startswith("$.days.0.10.") for d in r["differences_from_before"])
    assert r["before_sha256"] == sha256_json(RAW) and r["after_sha256"] == preview["would_send_sha256"]
    assert hass.states.get("sensor.thermostat_schedule_schedule_version").attributes["sha256"] == r["after_sha256"]
    assert FAKE_KEY not in caplog.text and FAKE_KEY not in json.dumps(r) and FAKE_KEY not in json.dumps(preview)


async def test_unchanged_schedule_can_be_written_back(hass, enabled, api):
    """The phase 3 gate: PUT the schedule exactly as read."""
    preview = await _call(hass, "preview_set_schedule")
    assert preview["identical"] and preview["write_token"]
    r = await _call(hass, "set_schedule", write_token=preview["write_token"])
    assert api.puts[0][2] == RAW_BODY and r["verified"] and r["differences_from_before"] == []


async def test_token_is_single_use_and_only_the_latest_counts(hass, enabled, api, freezer):
    first = await _call(hass, "preview_set_schedule", changes=EDIT)
    second = await _call(hass, "preview_set_schedule", changes=EDIT)
    with pytest.raises(ServiceValidationError, match="Unknown write token"):
        await _call(hass, "set_schedule", write_token=first["write_token"])
    await _call(hass, "set_schedule", write_token=second["write_token"])
    freezer.tick(60)
    with pytest.raises(ServiceValidationError, match="Unknown write token"):
        await _call(hass, "set_schedule", write_token=second["write_token"])
    assert len(api.puts) == 1


async def test_token_expires(hass, enabled, api, freezer):
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    freezer.tick(11 * 60)
    with pytest.raises(ServiceValidationError, match="expired"):
        await _call(hass, "set_schedule", write_token=preview["write_token"])
    assert api.puts == []


async def test_lost_update_guard_aborts_when_schedule_changed(hass, enabled, api):
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    dial = json.loads(TEXT)["schedule"]
    dial["days"]["1"]["1"]["temp"] = 20.0  # someone turns the dial meanwhile
    api.set_schedule_text(dial)
    with pytest.raises(HomeAssistantError, match="changed since the preview.*days.1.1.temp"):
        await _call(hass, "set_schedule", write_token=preview["write_token"])
    assert api.puts == []
    assert (await _call(hass, "list_backups"))["backups"] == []


async def test_lost_update_guard_sees_int_float_and_order_changes(hass, enabled, api):
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    api.text = TEXT.replace('"temp": 19,', '"temp": 19.0,')  # same number, different JSON
    with pytest.raises(HomeAssistantError, match="changed since the preview"):
        await _call(hass, "set_schedule", write_token=preview["write_token"])
    assert api.puts == []


async def test_writes_are_spaced_15_seconds(hass, enabled, api, freezer):
    await _call(hass, "set_schedule", write_token=(await _call(hass, "preview_set_schedule"))["write_token"])
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    with pytest.raises(HomeAssistantError, match="less than 15 s"):
        await _call(hass, "set_schedule", write_token=preview["write_token"])
    freezer.tick(16)
    await _call(hass, "set_schedule", write_token=preview["write_token"])  # still valid: it wasn't used
    assert len(api.puts) == 2


async def test_failed_put_reports_backup(hass, enabled, api):
    api.put_status = 500
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    with pytest.raises(HomeAssistantError, match="write failed.*Backup"):
        await _call(hass, "set_schedule", write_token=preview["write_token"])
    assert len(api.puts) == 1
    assert len((await _call(hass, "list_backups"))["backups"]) == 1


async def test_mismatch_after_write_is_reported_not_retried(hass, enabled, api):
    api.store_puts = False  # the device ignored it (e.g. the dial was in use)
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    with patch("custom_components.nle_schedule.writer.persistent_notification.async_create") as notify:
        r = await _call(hass, "set_schedule", write_token=preview["write_token"])
    assert r["verified"] is False and r["differences_from_sent"] and r["differences_from_before"] == []
    assert len(api.puts) == 1  # alerted, never rewritten automatically
    notify.assert_called_once()
    assert r["backup_id"] in notify.call_args.args[1]


# --- Whole-schedule input -----------------------------------------------------


async def test_label_built_or_invalid_schedule_gets_no_token(hass, enabled, api):
    labels = json.loads(TEXT)["schedule"]
    labels["days"]["1"]["1"]["temp"] = 19
    r = await _call(hass, "preview_set_schedule", schedule=labels)
    assert r["write_token"] is None and r["write_blocked"][0].startswith("precision: 1/1 temp")
    mode = {**RAW, "schedule_mode": "COOL"}
    r = await _call(hass, "preview_set_schedule", schedule=mode)
    assert r["write_token"] is None and "schedule_mode" in r["write_blocked"][0]
    bad = json.loads(TEXT)["schedule"]
    bad["days"]["1"]["1"]["time"] = 1000
    r = await _call(hass, "preview_set_schedule", schedule=bad)
    assert r["write_token"] is None and "15-minute" in r["write_blocked"][0]


# --- Backups and restore ----------------------------------------------------


async def test_backup_holds_the_exact_fetched_schedule(hass, enabled, api, hass_storage):
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    r = await _call(hass, "set_schedule", write_token=preview["write_token"])
    backups = (await _call(hass, "list_backups"))["backups"]
    assert [b["id"] for b in backups] == [r["backup_id"]]
    assert backups[0]["sha256"] == sha256_json(RAW) and backups[0]["reason"] == "before write"
    assert "schedule_json" not in backups[0]
    stored = hass_storage[f"{DOMAIN}.backups.{enabled.entry_id}"]["data"]["backups"][0]
    assert stored["schedule_json"] == json.dumps(RAW)  # 18.0 stays 18.0, key order kept


async def test_only_the_last_n_backups_are_kept(hass, enabled, api, freezer):
    for i in range(BACKUPS_KEPT + 2):
        temp = 20 + (i % 2)
        preview = await _call(hass, "preview_set_schedule", changes=[{"op": "set_temp", "day": "0", "key": "10", "temp": temp}])
        await _call(hass, "set_schedule", write_token=preview["write_token"])
        freezer.tick(20)
    backups = (await _call(hass, "list_backups"))["backups"]
    assert len(backups) == BACKUPS_KEPT
    assert backups[0]["saved_at"] > backups[-1]["saved_at"]  # newest first


async def test_restore_goes_through_the_same_guarded_write(hass, enabled, api, freezer):
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    first = await _call(hass, "set_schedule", write_token=preview["write_token"])
    freezer.tick(20)

    restore = await _call(hass, "preview_set_schedule", restore_backup=first["backup_id"])
    assert restore["restore_of"] == first["backup_id"] and restore["changed_entries"] == ["0/10"]
    assert restore["would_send"]["body"].encode() == RAW_BODY and restore["write_token"]

    # The guard applies: a change after the restore preview blocks it.
    api.text = api.text.replace('"temp": 19,', '"temp": 19.5,')
    with pytest.raises(HomeAssistantError, match="changed since the preview"):
        await _call(hass, "set_schedule", write_token=restore["write_token"])
    api.text = api.text.replace('"temp": 19.5,', '"temp": 19,')

    restore = await _call(hass, "preview_set_schedule", restore_backup=first["backup_id"])
    r = await _call(hass, "set_schedule", write_token=restore["write_token"])
    assert api.puts[-1][2] == RAW_BODY and r["verified"] and r["after_sha256"] == sha256_json(RAW)
    assert r["restore_of"] == first["backup_id"]
    newest = (await _call(hass, "list_backups"))["backups"][0]
    assert newest["reason"] == f"before restoring {first['backup_id']}"


async def test_unknown_backup_is_refused(hass, enabled, api):
    with pytest.raises(ServiceValidationError, match="No backup"):
        await _call(hass, "preview_set_schedule", restore_backup="nope")


async def test_removing_the_entry_deletes_its_backups(hass, enabled, api, hass_storage):
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    await _call(hass, "set_schedule", write_token=preview["write_token"])
    key = f"{DOMAIN}.backups.{enabled.entry_id}"
    assert key in hass_storage
    await hass.config_entries.async_remove(enabled.entry_id)
    await hass.async_block_till_done()
    assert key not in hass_storage


# --- Logging ------------------------------------------------------------------


async def test_logs_every_step_and_never_a_secret(hass, enabled, api, caplog, freezer):
    caplog.set_level(logging.DEBUG)
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    r = await _call(hass, "set_schedule", write_token=preview["write_token"])
    await _call(hass, "list_backups")
    freezer.tick(20)
    restore = await _call(hass, "preview_set_schedule", restore_backup=r["backup_id"])
    # A failing write whose error answer echoes secrets back.
    api.put_status = 500
    api.put_answer = '{"error": "bad", "authorization": "Bearer %s", "api_key": "%s", "token": "abc123secret"}' % (FAKE_KEY, FAKE_KEY)
    with pytest.raises(HomeAssistantError):
        await _call(hass, "set_schedule", write_token=restore["write_token"])
    # Refusals.
    with pytest.raises(ServiceValidationError):
        await _call(hass, "set_schedule", write_token="nope")

    info = "\n".join(rec.getMessage() for rec in caplog.records if rec.levelno >= logging.INFO)
    for expected in (
        "Write token issued for PUT",
        "token accepted (entries 0/10)",
        "Re-read matches the preview base",
        "Backup ",
        "PUT /thermostat/%s/schedule, " % DEVICE_ID,
        "-> HTTP 200 in",
        "Schedule written: PUT",
        "Read-back verified",
        "changed entries: 0/10",
        "list_backups: 1 kept",
        "Restore preview of backup",
        "-> HTTP 500 in",
        "answered HTTP 500",
        "Schedule write failed",
        "set_schedule refused: unknown write token",
    ):
        assert expected in info, expected
    debug = caplog.text
    assert "PUT body: {\"schedule\"" in debug and "Schedule after writing:" in debug
    leaks = [l for l in debug.splitlines() if FAKE_KEY in l or "Bearer" in l or "abc123secret" in l]
    assert leaks == []
    assert FAKE_KEY not in debug and "Bearer" not in debug and "abc123secret" not in debug
    assert "Authorization" not in debug


async def test_lost_update_log_names_the_entry(hass, enabled, api, caplog):
    caplog.set_level(logging.INFO)
    preview = await _call(hass, "preview_set_schedule", changes=EDIT)
    api.text = TEXT.replace('"temp": 18.89972', '"temp": 20.0')
    with pytest.raises(HomeAssistantError):
        await _call(hass, "set_schedule", write_token=preview["write_token"])
    assert "changed since the preview" in caplog.text and "1 differences in 1/1" in caplog.text


async def test_writes_off_is_logged(hass, api, caplog):
    caplog.set_level(logging.INFO)
    await _setup(hass, False)
    await _call(hass, "preview_set_schedule")
    with pytest.raises(ServiceValidationError):
        await _call(hass, "set_schedule", write_token="x")
    assert "no write token: schedule writes are off" in caplog.text
    assert "set_schedule refused: schedule writes are off" in caplog.text


def test_redact():
    from custom_components.nle_schedule.api import redact

    text = 'Bearer nle_abcdefgh123 {"api_key": "s3cret", "token":"t0k"} nle_zzzzzzzzzz plain'
    out = redact(text, "s3cret")
    assert "nle_abc" not in out and "s3cret" not in out and "t0k" not in out and "nle_zzz" not in out
    assert out.endswith("plain")
