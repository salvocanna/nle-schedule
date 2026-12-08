# Handoff: NLE Schedule, phases 1–2 built (2026-12-08)

Repo: https://github.com/salvocanna/nle-schedule (public). Release `v0.1.0` = `7d2aa86`. Plan: `docs/SCHEDULE_PLAN.md`.

## Status (2026-12-08 22:30 UTC)
- Marketplace: added as repo id `1489100596`, `v0.1.0` downloaded to `/config/custom_components/nle_schedule`. patricktr (`1114674397`, v1.3.0) untouched.
- `homeassistant.check_config` passed.
- **Pending:** an HA restart (blocked for the agent; the user does it), then the user adds the integration and enters a key. Next steps 3–6 below.

## Hard rules
- Never read, print or log any NLE API key. Keys live only in config entries.
- This integration is GET-only (`api.py` has no write method). Writing is plan phase 3 and is gated.
- The user's approval is needed for: Marketplace changes, HA restarts, and any schedule write.
- Leave the climate integration (`nolongerevil`, patricktr v1.3.0, Marketplace id `1114674397`) alone.

## What exists
`custom_components/nle_schedule/`:
- **api.py**: GET-only client. Fixed host `https://nolongerevil.com/api/v1`. The device ID is URL-quoted. Errors map to 401 → auth, 429, connection failure, other.
- **config_flow.py**: the user enters a key, it is validated with `GET /devices`, and a single device is picked automatically. unique_id is the device ID, never derived from the key. Reauth is supported. Options: `week_start` (monday or sunday).
- **coordinator.py**: GETs the schedule every 5 minutes. 401 → reauth; other errors → `UpdateFailed`, or setup retry at startup.
- **sensor.py**: three sensors:
  - Schedule: state is a 12-character hash; attributes are `ver`, `name`, `schedule_mode`, `days` and `week_start`.
  - Scheduled target: °C, plus since, until and label.
  - Next schedule change: a timestamp, plus temp and label.
- **calendar.py**: one event per setpoint period. "Continuation" entries are skipped, since they are filler at midnight.
- **timeline.py**, **schedule_tools.py**: pure logic (day mapping, periods, strict diff, PUT body).
- **services.py**: `get_schedule` and `preview_set_schedule`, both response-only and read-only.

## Verified (offline only)
- `pytest -q` → **15 passed**. The tests run in HA's real test harness (HA 2026.2.3, Python 3.13), with the NLE HTTP API mocked in its documented shape and the clock frozen at Mon 2026-12-07 10:40 Europe/London. They cover:
  - config flow: success, bad key, no devices; unique_id is not derived from the key;
  - entity states;
  - the week_start option shifting days;
  - the calendar REST API returning exact events across a week boundary;
  - get vs preview: identical bytes and hashes;
  - preview reporting a change and int/float drift;
  - HTTP 503 → setup retry; HTTP 401 → reauth;
  - only GETs, only to the fixed host, and the key absent from logs and responses.
- Mutation checks: breaking the Sunday mapping or the continuation skip fails 2 tests each. Restored afterwards.
- Earlier, the same `schedule_tools` code was mutation-checked in the fork prototype (`../nle-fork`, branch `schedule-readonly`, now superseded).

Re-run: see README → Development.

## Assumptions to verify live
1. **Day "0"**: Monday (default) or Sunday. The docs conflict.
2. **Schedule times** are local wall-clock time in the HA time zone (Europe/London).
3. **Format**: the hosted GET returns days as keyed objects, as the docs say. Lists are also accepted.

## Next steps
1. ~~Push and create release v0.1.0~~ done.
2. ~~Marketplace add + download~~ done. Restart HA: **user**.
3. The user adds the "NLE Schedule" integration and pastes a key (ideally read-only). The agent never handles the key.
4. Live proof:
   - `nle_schedule.preview_set_schedule` with no args → `identical: true`, `sent: false`;
   - `get_schedule.schedule_sha256 == preview.would_send_sha256`.
5. Side by side: when the thermostat moves to a scheduled setpoint, `climate.living_room_nest` (patricktr) and `sensor.*_scheduled_target` (ours) should agree. Compare with the history tools.
6. Day check:
   - while no override is active, `sensor.*_scheduled_target` should equal the target of `climate.living_room_nest`;
   - if it doesn't, set `week_start: sunday` and re-check;
   - confirm again at the next scheduled change;
   - record the answer in the plan and the README.
7. Then: a week-grid card (JavaScript shipped inside this integration), then the phase 3 design review.

Live facts (2026-12-08): device `7a9ee8d4-3031-4460-9c84-8c0735a9ab8f`, `climate.living_room_nest`, heat only, target 19.5 °C.
