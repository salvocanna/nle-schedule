# NLE Schedule

A Home Assistant view of the weekly schedule on a Nest thermostat running [No Longer Evil](https://nolongerevil.com) (hosted API).

It sits alongside the climate integration (for example [patricktr/NoLongerEvil-HomeAssistant](https://github.com/patricktr/NoLongerEvil-HomeAssistant)) and never controls the thermostat. Writing the schedule is possible but off by default (see below). The schedule keeps running on the thermostat itself, so nothing changes if Home Assistant is down.

## What you get
- **Calendar** `calendar.<name>_schedule_calendar` (`calendar.<name>_schedule_schedule` on installs from before 0.4.0b3; its state is always On, as some period is always running): one event per scheduled setpoint period.
- **Sensors**:
  - Schedule version (`sensor.<name>_schedule_schedule_version`; installs from before 0.4.0b3 keep `sensor.<name>_schedule_schedule`): state is a short hash, attributes are the full schedule, and the recorder keeps every change.
  - Scheduled target: what the schedule asks for right now.
  - Next schedule change: when the next setpoint starts, and its temperature.
- **Services** (read-only unless noted):
  - `nle_schedule.get_schedule`
  - `nle_schedule.preview_set_schedule`: shows the exact body a write would send, and the diff. Sends nothing. Takes either `changes` (edit ops: `set_temp`, `move`, `add`, `delete`) applied in Python to a fresh GET, so untouched entries stay byte-identical, a whole `schedule`, or `restore_backup` (a backup id). With `base_sha256` it returns `stale: true` instead if the schedule changed meanwhile. When writes are enabled and the body passes every check it also returns a single-use `write_token`; otherwise `write_blocked` says why not. Whole-schedule input that changes a temperature's JSON type or only its unrounded value (same 0.5 °C label) is reported in `precision_warnings` and gets no token.
  - `nle_schedule.list_backups`: the schedule backups kept before each write (last 10).
  - `nle_schedule.set_schedule` (**writes**, off by default): sends the body of the latest preview, named by its `write_token`, once. It re-reads the schedule and aborts if it changed since the preview, stores a backup, sends `PUT` with the previewed bytes, re-reads and reports the diff. Restoring a backup is a preview with `restore_backup`, then `set_schedule`.
- **Card** `custom:nle-schedule-card`: bundled and loaded automatically, with no resource to add. Shows the now/next line, an override badge, and the next 7 days starting today. Admins get an editor (list, plus a draggable timeline) with undo, copy day and review. **Review only previews: nothing is written to the thermostat in this version.**
  ```yaml
  type: custom:nle-schedule-card
  entity: sensor.thermostat_schedule_schedule_version
  climate_entity: climate.thermostat   # optional: enables the override badge
  ```

Polls `GET /thermostat/{id}/schedule` every 5 minutes, about 0.2 requests/min of NLE's 20/min per key.

## Setup
Install as a custom repository in the Marketplace, restart, then add **NLE Schedule** and paste an NLE API key. A read-only key is enough unless you turn on writes.

The key is sent only to `https://nolongerevil.com/api/v1`, and only in the Authorization header. It is not logged.

**Days:** the API's day `"0"` is **Monday**. Verified against a real thermostat on 2026-12-08, and NLE's own dashboard agrees, even though the v1 API docs say Sunday. Options keep two settings apart: *Day "0" in the API's schedule is* (a fact, default Monday; Sunday stays only as an escape hatch) and *First day of the week on screen* (display order only, never changes which day is written). Entries set up before 0.5 keep their old `week_start` value in both.

**Writes:** off unless *Allow schedule writes* is turned on in the options (needs a read-write key). The card never writes.

**Temperatures:** labels are rounded to 0.5 °C like the thermostat's display; the "Scheduled target" sensor keeps the raw value.

**Logs:** every write step logs at INFO (token issued or refused, re-read match, backup, `PUT` with size, hash, status and time, read-back result). Full bodies log at DEBUG. The API key and the Authorization header are never logged. For DEBUG:
```yaml
logger:
  logs:
    custom_components.nle_schedule: debug
```

## Development
```bash
uv venv --python 3.13 .venv-test
uv pip install --python .venv-test/bin/python pytest-homeassistant-custom-component
.venv-test/bin/python -m pytest -q
cd frontend && pnpm install --frozen-lockfile && pnpm check   # typecheck, unit tests, build (size budgets), Chromium e2e at 4 widths
```
The built card is committed under `custom_components/nle_schedule/frontend/`; rebuild with `pnpm build` after editing `frontend/src`.
