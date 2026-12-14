# Handoff: NLE Schedule, phases 1–2 live-verified; card v0.2.0 built (2026-12-08)

## Card (v0.2.0, not yet installed in HA)
- Design trail: `docs/card/` (brief, proposals A/B/C, three reviews, DECISION.md).
- Source `frontend/src` (Lit + TS, esbuild); bundle committed to `custom_components/nle_schedule/frontend/` (card 12 KB gzip incl. Lit, editor chunk 9 KB).
- Preview path: card sends ops + `base_sha256` → Python applies them on a fresh raw GET → returns would-send PUT. Nothing is sent. One INFO log line per preview, without the key.
- Checks: 33 pytest, 8 model tests, 16 Chromium e2e checks (280/360/768/1280 px, touch drag, keyboard, reduced motion, stale, non-admin).
- Install needs the user's OK: Marketplace update to v0.2.0 + HA restart, then add the card YAML from the README.

Repo: https://github.com/salvocanna/nle-schedule (public). Release `v0.1.0` = `7d2aa86`. Plan: `docs/SCHEDULE_PLAN.md`.

## Status (2026-12-08 22:50 UTC)
- Installed via HACS (v0.1.0), HA restarted, the config entry loaded. The separate climate integration was left untouched.
- The integration was GET-only here. Since branch `write-readiness` (2026-12-14) a guarded `set_schedule` exists, off by default; see SCHEDULE_PLAN.md → Phase 3.
- Entities: `sensor.<name>_thermostat_schedule_{schedule,scheduled_target,next_schedule_change}`, `calendar.<name>_thermostat_schedule_schedule`.
- Steps 3–6 are done (see "Verified live"). Next: step 7.

## Hard rules
- Never read, print or log any NLE API key. Keys live only in config entries.
- Writing is plan phase 3: only `writer.py` calls `api.put_schedule`, behind the `allow_writes` option (off), a preview token, a re-read and a backup.
- The user's approval is needed for: Marketplace changes, HA restarts, and any schedule write.
- Leave the separate climate integration (the one that provides the `climate.*` thermostat entity) alone.

## What exists
`custom_components/nle_schedule/`:
- **api.py**: GET-only client. Fixed host `https://nolongerevil.com/api/v1`. The device ID is URL-quoted. Errors map to 401 → auth, 429, connection failure, other.
- **config_flow.py**: the user enters a key, it is validated with `GET /devices`, and a single device is picked automatically. unique_id is the device ID, never derived from the key. Reauth is supported. Options: `day_zero` and `first_day` (were one `week_start` before 1.2), `allow_writes` (off).
- **coordinator.py**: GETs the schedule every 5 minutes. 401 → reauth; other errors → `UpdateFailed`, or setup retry at startup.
- **sensor.py**: three sensors:
  - Schedule: state is a 12-character hash; attributes are `ver`, `name`, `schedule_mode`, `days` and `week_start`.
  - Scheduled target: °C, plus since, until and label.
  - Next schedule change: a timestamp, plus temp and label.
- **calendar.py**: one event per setpoint period. "Continuation" entries are skipped, since they are filler at midnight.
- **timeline.py**, **schedule_tools.py**: pure logic (day mapping, periods, strict diff, PUT body).
- **services.py**: `get_schedule` and `preview_set_schedule`, both response-only and read-only.

## Verified (offline only)
- `pytest -q` → **16 passed**. The tests run in HA's real test harness (HA 2026.2.3, Python 3.13), with the NLE HTTP API mocked in its documented shape and the clock frozen at Mon 2026-12-07 10:40 Europe/London. They cover:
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

## Verified live (2026-12-08 ~22:46 UTC)
Re-verify with the same calls; they are all read-only.
1. **Round trip:** `nle_schedule.preview_set_schedule` with no args → `identical: true`, `differences: []`, `sent: false`. `get_schedule.schedule_sha256` = `preview.would_send_sha256` = `current_sha256`. The hash changes if the schedule is edited, so compare the two calls with each other.
2. **Day "0" = Monday.**
   - Every target change of the climate entity over two days matched the Monday-start mapping at the scheduled time.
   - A Sunday start mismatched every one.
   - NLE's own dashboard also lists rows Monday→Sunday from `days` "0"→"6".
   - The few deviations seen were manual overrides that ended at the next setpoint, which is normal Nest behaviour.
3. **Times** are local wall-clock seconds from midnight (not yet proven across DST).
4. **Format:** days are keyed objects (`{"0": {"0": {...}}}`), with `entry_type` `continuation` at time 0 on every day = the previous day's last setpoint (it wraps Sun→Mon). Each entry: `temp`, `time`, `type`, `entry_type`, `touched_at`, `touched_by`, `touched_tzo`. Temps are raw floats (e.g. 18.89972).
5. **Display rounding:** the device and the climate entity show the setpoint rounded to 0.5 °C, half-to-even (20.75→21, 19.25→19, 19.66→19.5). Labels now use that (`display_temp`); the sensor state keeps the raw value. NLE's web dashboard rounds to whole degrees instead.

## Still unverified
- DST behaviour (next change: 2027-03-28).
- `touched_by` meanings: values seen are 1, 2 and 6. NLE's web editor writes 1; dial edits look like 2.

## Next steps
1. ~~Push and create release v0.1.0~~ done.
2. ~~Marketplace add + download~~ done. Restart HA: **user**.
3. The user adds the "NLE Schedule" integration and pastes a key (ideally read-only). The agent never handles the key.
4. Live proof:
   - `nle_schedule.preview_set_schedule` with no args → `identical: true`, `sent: false`;
   - `get_schedule.schedule_sha256 == preview.would_send_sha256`.
5. Side by side: when the thermostat moves to a scheduled setpoint, the climate entity and `sensor.*_scheduled_target` (ours) should agree. Compare with the history tools.
6. Day check:
   - while no override is active, `sensor.*_scheduled_target` should equal the climate entity's target;
   - if it doesn't, set `week_start: sunday` and re-check;
   - confirm again at the next scheduled change;
   - record the answer in the plan and the README.
7. Then: a week-grid card (JavaScript shipped inside this integration), then the phase 3 design review. See `docs/NLE_WEB_EDITOR_NOTES.md` for how NLE's own editor writes.

## Incident 2026-12-09: false "Authentication expired"
- NLE answered one overnight poll with 401 (the climate integration logged the same kind of flap earlier). v0.2.0 asked for reauth on the first 401; HA then stops polling, so the sensors stayed unavailable until a manual reload (key fine).
- v0.2.1: once running, 401s count as failed updates until 3 in a row (10 min); a later success withdraws the open reauth flow, which also removes its repair. A 401 during setup still asks for reauth immediately.
