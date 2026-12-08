# NLE Schedule

A read-only Home Assistant view of the weekly schedule on a Nest thermostat running [No Longer Evil](https://nolongerevil.com) (hosted API).

It sits alongside the climate integration (for example [patricktr/NoLongerEvil-HomeAssistant](https://github.com/patricktr/NoLongerEvil-HomeAssistant)) and never controls the thermostat. The schedule keeps running on the thermostat itself, so nothing changes if Home Assistant is down.

## What you get
- **Calendar** `calendar.<name>_schedule_schedule`: one event per scheduled setpoint period.
- **Sensors**:
  - Schedule: state is a short hash, attributes are the full schedule, and the recorder keeps every change.
  - Scheduled target: what the schedule asks for right now.
  - Next schedule change: when the next setpoint starts, and its temperature.
- **Services** (response-only, read-only):
  - `nle_schedule.get_schedule`
  - `nle_schedule.preview_set_schedule`: shows the exact body a write would send, and the diff. Sends nothing. Takes either `changes` (edit ops: `set_temp`, `move`, `add`, `delete`) applied in Python to a fresh GET, so untouched entries stay byte-identical, or a whole `schedule`. With `base_sha256` it returns `stale: true` instead if the schedule changed meanwhile.
- **Card** `custom:nle-schedule-card`: bundled and loaded automatically, with no resource to add. Shows the now/next line, an override badge, and the next 7 days starting today. Admins get an editor (list, plus a draggable timeline) with undo, copy day and review. **Review only previews: nothing is written to the thermostat in this version.**
  ```yaml
  type: custom:nle-schedule-card
  entity: sensor.living_room_thermostat_schedule_schedule
  climate_entity: climate.living_room_nest   # optional: enables the override badge
  ```

Polls `GET /thermostat/{id}/schedule` every 5 minutes, about 0.2 requests/min of NLE's 20/min per key.

## Setup
Install as a custom repository in the Marketplace, restart, then add **NLE Schedule** and paste an NLE API key. A read-only key is enough.

The key is sent only to `https://nolongerevil.com/api/v1`, and only in the Authorization header. It is not logged.

**Week start:** day `"0"` is **Monday**. Verified against a real thermostat on 2026-12-08, and NLE's own dashboard agrees, even though the v1 API docs say Sunday. The Sunday option stays only as an escape hatch.

**Temperatures:** labels are rounded to 0.5 °C like the thermostat's display; the "Scheduled target" sensor keeps the raw value.

## Development
```bash
uv venv --python 3.13 .venv-test
uv pip install --python .venv-test/bin/python pytest-homeassistant-custom-component
.venv-test/bin/python -m pytest -q
cd frontend && pnpm install --frozen-lockfile && pnpm check   # typecheck, unit tests, build (size budgets), Chromium e2e at 4 widths
```
The built card is committed under `custom_components/nle_schedule/frontend/`; rebuild with `pnpm build` after editing `frontend/src`.
