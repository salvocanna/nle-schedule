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
