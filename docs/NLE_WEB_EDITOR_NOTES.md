# How NLE's own web editor writes schedules (reference for phase 3)

Taken from the nolongerevil.com dashboard's client bundle (Dec 2026). This is reference only: we copy its write semantics, not its UI.

- **Write = full replace.** It GETs `/thermostat/{id}/schedule`, edits a local copy, then sends `PUT /thermostat/{id}/schedule` with body `{"schedule": <whole schedule>}`, then GETs again.
  - There is no revision or If-Match check, so a concurrent dial edit between the GET and the PUT is lost. That is the same hazard our plan guards against.
- **Validation before save:**
  - times are multiples of 900 s (15 min) in `[0, 86400)`;
  - no duplicate times within a day;
  - continuation entries can't be deleted.
- **New entry:** the key is `max(existing index)+1` as a string. A setpoint looks like:
  - `{entry_type: "setpoint", type, time, temp, touched_at: now, touched_by: 1, touched_tzo: -25200}`;
  - `touched_tzo` is hard-coded (US Pacific), whatever the user's time zone;
  - RANGE uses `"temp-min"` / `"temp-max"`, with hyphens.
- **Moved entry:** only `time` and `touched_at` change. Other entries are sent back untouched.
- **New/empty schedule template:** `{ver: 2, name: "New Schedule", schedule_mode: "HEAT", days: {0..6: {}}}`.
- The display shows day rows "0"→"6" as Monday→Sunday, and rounds temperatures to whole degrees.
- Other dashboard endpoints (session-auth, not the v1 key API): `/api/schedule/generate` (AI), `/api/structure/weather`, `/api/structure/location`, `/api/devices/{id}`, `/api/api-keys`.
