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
3. **Guarded write.** *Medium confidence; design only.* `set_schedule(changes)` would:
   - fetch, patch only the targeted entries, and write back every other key exactly as read;
   - keep `schedule_mode` unchanged;
   - serialize writes, with one writer and none within 15 seconds;
   - back up before each write;
   - re-read after the next device wake-up (up to about 5 minutes) and after the next scheduled change;
   - raise `HomeAssistantError` on any failure or mismatch.

   Gate: before any real write, PUT the unchanged schedule back exactly as read and confirm nothing changes.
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
- When to run the phase 3 gate (a single real, unchanged-schedule PUT).
