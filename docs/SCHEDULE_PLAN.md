# Nest (NLE hosted) schedule control from Home Assistant: plan

## Principles (fixed)
- The thermostat owns the schedule. HA and agents read and edit it but never act as the scheduler, so the Nest works with HA down.
- Temporary changes go through `climate.set_temperature` (an override held until the next scheduled change). Edits to the weekly schedule are rare and approved by the user.
- Separate integration `nle_schedule` (this repo). The climate integration (patricktr) is left untouched and keeps its own updates.
- Each integration keeps its NLE API key in its own config entry. No `secrets.yaml`, no REST YAML. A read-only key is enough until phase 3.
- Every write is checked before and after it happens. If a check fails, stop and alert; never rewrite automatically.

## Known protocol facts and hazards
Sources: NLE docs (`api-reference/v1/schedule`, `nest-protocol/bucket-schedule`) and the self-hosted server's source.
- The device replaces its entire schedule on every push; there are no setpoint-level diffs. The server merges device uploads by top-level key, and all days sit under `days`. So a full-schedule PUT is the intended path.
- The hosted API has no revision number or If-Match, so it cannot detect a write made from a stale read. The device silently drops a push when:
  - the dial is being edited at that moment;
  - the push's timestamp is older than the device's copy;
  - a second push lands within 15 seconds (only the last one counts).
- The docs disagree on day numbering: the v1 page says `"0"` = Sunday, the protocol page says `"0"` = Monday. They also disagree on day format (keyed objects vs lists). **Settled 2026-12-08 from live data: `"0"` = Monday, keyed objects.** See HANDOFF → Verified live.
- `schedule_mode` must match the thermostat's mode, or the device ignores the schedule.
- With Auto-Schedule (learning) on, the device rewrites the schedule itself, so there are two writers.

## Decision: temperature precision (Q1, 2026-12-14)
**Raw passthrough for every entry the request does not name; the edited value alone snaps to 0.5 °C and is stored as a float. Labels stay at 0.5 °C (half-to-even).** This is option (d) with a 0.5 step, plus option (a) for display. Tests: `tests/test_precision.py`, one per scenario.

Why:
- **No drift is a hard rule, so nothing may touch an unedited entry.** Edits are ops applied to the raw GET in Python, so an untouched entry is the very object the API returned and serializes to the same bytes (scenarios 1, 2, 3, 5, 7, 8; the random-edit test in `test_changes.py` checks 600 sequences). Rounding at 0.1 °C would still rewrite most dial-set entries on every save, which is why (b) as a write rule and (c) are rejected; the (c) test shows one save rewriting 7 of 8 entries.
- **The edited value snaps to 0.5 °C** because that is what the device shows and what its dial can set in °C. A value of 19.3 would display as 19.5 anyway, so storing 19.3 only creates a later mismatch between label and value. Snapping uses the same half-to-even rule as the labels, so the stored value equals its own label (scenario 4). It is clamped to 9–32 °C and always written as a float (19 → 19.0), like the dial's values.
- **A moved entry keeps its raw temperature** (scenario 3): only `time` and the touch stamp change, as in NLE's own editor.
- **Labels never reach the PUT body**, so label precision is a display question only. 0.5 °C matches the thermostat and HA's climate entity.
- **Whole-schedule input can't say which entries were meant**, so `preview_set_schedule` reports `precision_warnings` for any temperature whose JSON type changed (18 → 18.0) or whose raw value changed while its 0.5 °C label stayed the same (a schedule rebuilt from labels, scenario 9). A preview with warnings gets no write token, so it can't be written. An agent should send edit ops instead.
- **Concurrency (scenario 6)** is a stale-read problem, not a precision one: preview reports `stale`, and the write path re-reads and compares before every PUT (below).

Limits: the 0.5 °C step assumes a °C thermostat. A °F display steps by 1 °F (0.556 °C), so edits from a °F user would need their own snap; not supported yet. Deleting a day's last setpoint leaves the next day's continuation as it was, as NLE's editor does; the device is expected to recompute it.

## Phases
1. **Read-only services + validation (built, offline-tested).** *High confidence.*
   - `nle_schedule.get_schedule`: returns the schedule verbatim.
   - `nle_schedule.preview_set_schedule`: returns the exact PUT body and a strict diff, and sends nothing.
   - Prove that GET and the mocked set do not differ when nothing changes: offline tests, then on the live instance.
   - Settle the day numbering and format from real data. Read-only check: today's entries under each numbering against the current target.
2. **Schedule sensor, calendar and next-change sensor (built, offline-tested).** *High confidence.* A custom week-grid card can follow, shipped as JavaScript inside this integration. Poll `get_schedule` every 5 minutes into a sensor whose state is a short hash and whose attributes hold the schedule. The recorder keeps the history, and agents can see changes made by learning or on the dial.
3. **Guarded write.** *Built and offline-tested (2026-12-14); never run live.* `nle_schedule.set_schedule(write_token)`, in `writer.py`:
   - off unless the entry's `allow_writes` option is on (default off). The card never calls it;
   - sends only the body of the latest `preview_set_schedule` call, named by the single-use `write_token` that preview returned (valid 10 minutes). A new preview replaces the token. A preview gets no token if writes are off, if the body fails `write_problems` (day keys, 15-minute times, duplicates, `schedule_mode` changed) or if it has `precision_warnings`;
   - edits are ops patched onto the raw GET, so every other key goes back exactly as read; `schedule_mode` is checked unchanged;
   - one write at a time (a lock), and none within 15 seconds of the last;
   - **lost-update guard:** GETs again right before the PUT and aborts if the schedule differs in any way (strict compare, so 18 vs 18.0 and key order count) from the one the preview was built on;
   - **backup:** stores that fresh schedule, as the exact JSON text, in HA storage (last 10 per entry, deleted with the entry) and aborts if it can't. `list_backups` lists them; restoring is `preview_set_schedule(restore_backup=id)` then `set_schedule`, so it goes through the same guards;
   - sends `PUT /thermostat/{id}/schedule` with the previewed bytes and `Content-Type: application/json`;
   - GETs again and reports `verified`, `differences_from_sent` and `differences_from_before`. A mismatch logs a warning and raises a persistent notification; nothing is rewritten automatically. A failed PUT raises `HomeAssistantError` naming the backup.
   - Still to do: re-read after the next device wake-up (up to about 5 minutes) and after the next scheduled change. The coordinator's 5-minute poll and the schedule sensor's history cover this today, but nothing compares them with the write automatically.

   Gate: before any real edit, PUT the unchanged schedule back exactly as read (`preview_set_schedule` with no input gives a token for it) and confirm nothing changes. Only the user starts this, by turning on `allow_writes` and approving the call.

   **Assumptions a captured save from NLE's web editor would confirm** (until then they come from reading its client bundle, see NLE_WEB_EDITOR_NOTES.md):
   - the body is exactly `{"schedule": <whole schedule>}` with nothing else (no device id, no `ver` bump, no timestamp wrapper);
   - the method is `PUT` on `/thermostat/{id}/schedule` with the API key, and the hosted API stores the schedule verbatim, returning it unchanged on the next GET (our tests' fake API assumes this);
   - `Content-Type: application/json`, and the answer needs no parsing (we check with a GET instead);
   - the editor does not touch continuation entries after a delete or move; the device recomputes them;
   - the editor writes `touched_by: 1`. We stamp edited entries with HA's real UTC offset in `touched_tzo`, where the editor hard-codes US Pacific; the device is not expected to care.

4. **Fixes for the climate integration, sent upstream as PRs to patricktr.** *High confidence on what; scheduling is TBD.*
   - failed writes raise errors;
   - `ConfigEntryNotReady` and reauth at setup;
   - 429 backoff;
   - rounded setpoints;
   - cloud base URL locked to https;
   - the key removed from the unique_id.
5. **Agent policy.** Read freely. Use overrides for temporary needs. Schedule edits need user approval plus a phase-3 re-read.

## Open decisions (user)
- Auto-Schedule (learning): turn it off on the device if agents should own the schedule. Otherwise agents stay on phases 1–2 plus overrides.
- When to run the phase 3 gate (a single real, unchanged-schedule PUT). Needs: a read-write key in this entry, `allow_writes` on, and approval of the exact preview.
