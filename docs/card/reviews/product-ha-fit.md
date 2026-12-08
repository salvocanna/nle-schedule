# Review: product fit and HA fit of card proposals A, B, C

Reviewer lens: what the user asked for, first-build risk, HA extension points, the byte-identical invariant end to end, and what the integration has to change.
Scores run from 1 (poor) to 5 (strong).

| Dimension | A: ribbon + day editor | B: zoomable curve | C: agenda card + panel |
|---|---|---|---|
| Fit to the ask: upcoming view and editing *in the card* | 5 | 3 | 3 (editing moves to a panel) |
| Touch and mobile editing | 4 | 2 (gesture-heavy, hidden) | 5 (full screen) |
| Responsive at 280–1280 px | 4 | 3 | 4 |
| First-build risk (5 = lowest) | 3 (two editor layouts) | 1 (custom pinch/pan on iOS webview) | 2 (two surfaces, HA internals) |
| HA fit: registration, theming, sections grid, upgrades | 4 | 3 | 3 (panel is good; `ha-*` internals are fragile) |
| Accessibility | 4 (list mode) | 1 (needs a parallel list) | 4 |
| Invariant safety as written | 2 | 2 | 2 |
| **Total (/35)** | **26** | **15** | **23** |

**Verdict: NEEDS REVISION, then build a trimmed A.** A matches the brief most literally: it shows the upcoming week and edits inside the card, and its list mode gives a precise, accessible, touch-safe fallback. The MVP should take A's ribbon, list editor and review sheet, plus C's "Now" header and expandable day rows. The drag timeline, the desktop 2D chart, C's panel and all of B come later. None of the three proposals actually guarantees the byte-identical invariant. All three rely on "untouched entries are copied by reference" in JavaScript. That copy does not survive the JSON trip to HA, so the invariant has to move server-side (see Critical gap 1).

## Critical gaps (must resolve before build)

1. **The invariant breaks on the trip card → HA → preview.** Copying by reference in `model.ts` only protects the in-memory object. `JSON.parse`/`JSON.stringify` in the browser:
   - turns an integral float (`18.0`) into `18`, and `strict_diff` reports `type int != float` (`tests/test_init.py::test_preview_reports_change` already encodes this);
   - re-orders integer-like object keys (`"0"…"N"` day and entry keys) in ascending numeric order, and `strict_diff` reports "same keys, different order".

   The live schedule happens to dodge both today: it has no integral floats and its keys are already in numeric order. But Q1 scenario 8 says this must not depend on luck. Fix: the card sends **edit operations, not a whole schedule**, e.g. `changes: [{op: "set"|"add"|"delete", day, key, time?, temp?, temp_min?, temp_max?}]`, plus `base_sha256`. The integration applies them in Python to the fresh GET and builds the PUT body. Untouched entries then never leave Python, so they are byte-identical by construction.
2. **Stale baseline (Q1 scenario 6).** The card's baseline may come from sensor attributes up to 5 minutes old. `preview_set_schedule` has to compare `base_sha256` with the fresh GET and return `stale: true`, applying nothing, when they differ. The card then offers "Reload and re-apply".
3. **Server-side validation and stamping.** NLE's rules must be enforced in Python: 900-second steps in [0, 86400), no duplicate times, continuation entries can't be deleted, a new key is max+1, RANGE uses hyphenated keys. Otherwise a buggy card produces a "valid-looking" preview. `touched_at` should be stamped by the server. `touched_tzo` needs a decision: NLE's editor hard-codes −25200, while A proposes the local offset. Record that decision in `SCHEDULE_PLAN.md`.
4. **Multiple config entries.** `_coordinator()` raises "Several thermostats are set up; pass config_entry_id". The card only knows its entity, and `hass.entities` (the display registry) is not a reliable source for `config_entry_id`. Add a `config_entry_id` attribute to `sensor.<x>_schedule` as the hint, and have the card pass it on every service call.

## Important gaps

1. **Logging.** The preview logs nothing today. Add one INFO line per preview: device id, method, path, `would_send_sha256`, the byte count and the list of changed paths. Put the full body at DEBUG. The key is never in the body, but keep the existing `caplog` "no key" assertion as a regression test.
2. **Registration, done once per HA start and not per entry.**
   - Register `async_register_static_paths([StaticPathConfig("/nle_schedule/nle-schedule-card.js", …, cache_headers=True)])` and `frontend.add_extra_js_url(hass, url + "?v=<manifest version>")` from `async_setup`, guarded so a second config entry or a reload doesn't add the script twice.
   - Add `"dependencies": ["frontend", "http"]` to the manifest.
   - The bundle must register its element and its `window.customCards` entry idempotently (`if (!customElements.get(...))`), because `add_extra_js_url` loads it on every page for every user.
3. **Admin-only.** HA services have no admin gate. The preview is read-only and harmless, but phase 3 writes will not be. The card should hide its edit controls when `!hass.user.is_admin`, and the plan should note that the future write service must check `call.context.user_id` itself. C's panel gets this for free with `require_admin=True`.
4. **Sections view.** Implement `getGridOptions()` (min 6 columns, default 12, `rows: "auto"` while editing) and `getCardSize()` for masonry, plus `getStubConfig()` so the picker preselects the schedule sensor. Without these the card renders badly in the default (sections) dashboard.
5. **HA upgrade fragility.** Do not use `ha-textfield`, `ha-select` or `ha-dialog` in the MVP. They are lazy-loaded and unversioned, and may not be defined when a custom card renders. Use native inputs styled with HA theme variables (`--primary-color`, `--card-background-color`, `--ha-card-border-radius`) inside `ha-card`, which is safe.
6. **Calling response-only services.** Use `hass.callWS({type: "call_service", domain, service, service_data, return_response: true})` or `hass.callService(domain, service, data, undefined, false, true)`, which returns `{response}`. Wrap it in one helper that tests can mock. `get_schedule` is the baseline for editing; the sensor attributes are only for display.
7. **The 0.5 °C step is provisional (Q1).** Edited values snap to 0.5. The diff must show raw before and after (`18.89972 → 19`), never rounded labels on both sides.

## Recommended MVP (slice 1)

**In scope:**
- C's "Now" header: scheduled temperature, until when, the next change, and an override badge from the `climate` entity.
- A's 7-day ribbon, starting today: temperature colours from theme variables, a now line, and labels only where they fit. It collapses to C's text summary rows under 320 px.
- Tapping a day opens a **day sheet**:
  - **list editor:** time stepper ±15 min, temperature ±0.5, delete, and add;
  - on phones, a vertical 24 h timeline where **tapping** a block opens the same controls;
  - copy day to other days, undo/redo, Discard.
- **Review changes:** calls the preview service with `changes` and shows the human diff, the collapsible would-send PUT, a "Nothing was sent" banner, and the stale state.
- Motion: sheet slide, FLIP on row reorder, expand and collapse of rows. All of it switches off under `prefers-reduced-motion`.
- One bundle, committed, auto-loaded. A visual config editor is optional: YAML `entity:` is enough.

**Deferred:**
- slice 2: drag handles on the phone timeline;
- slice 3: the ≥600 px 2D step chart with keyboard drag;
- C's admin panel, only if the in-card editor proves cramped;
- B's zoomable curve and the room-temperature history overlay, possibly as a later read-only "insight" view;
- `ha-*` components;
- the visual card editor;
- writes (phase 3).

**Why this slice:** it de-risks the two things that are actually unknown, the invariant pipeline and the responsive layout at 280 px, without custom gesture code. Drag can be added later on top of the same edit operations.

## Acceptance criteria (MVP)

1. Given HA is started with the integration installed via the Marketplace, when the user opens "Add card", then "NLE Schedule" is listed, and no manual resource or YAML step is needed.
2. Given two config entries and a reload of either one, the card script is requested exactly once per page load, and `customElements.define` throws no error.
3. The schedule sensor exposes `config_entry_id`. With two entries set up, each card's preview calls include that card's entry id and succeed.
4. At 280, 360, 768 and 1280 px card widths (Playwright), the card shows the next 7 days starting today. It has no horizontal scrollbar, and every interactive control has a hit area of at least 44×44 px.
5. The day of week follows `week_start`, and with `week_start` Monday, day `"0"` renders as Monday.
6. When the `climate` target differs from `sensor.<x>_scheduled_target`, an override badge is visible. When they are equal, it is absent.
7. Edits obey NLE's rules in both the card and the service:
   - times snap to 900 s;
   - a duplicate time in a day is rejected with an inline message;
   - continuation entries offer no delete;
   - a new entry's key is max+1;
   - edited temperatures snap to 0.5 °C.

   The service returns a validation error for the same violations when sent directly.
8. Given any sequence of random edits (a property test, ≥500 runs, in both TS and pytest), the preview's `differences` lists only paths of entries the user changed, added or deleted. Every other entry's serialized bytes equal the fresh GET's.
9. A fixture containing an integral float (`18.0`) and out-of-order integer keys previews as `identical: true` when no edits are made.
10. If `base_sha256` ≠ the fresh GET's hash, the response is `stale: true` and nothing is applied, and the card shows "Schedule changed on the device".
11. Every preview returns `sent: false`. `aioclient_mock` records no non-GET calls. One INFO log line contains the path and `would_send_sha256`, and the API key appears in no log line or response.
12. For non-admin users the card shows the view without any edit controls.
13. With `prefers-reduced-motion: reduce`, no transition or animation lasts longer than 0 ms.
14. The list editor can be fully operated by keyboard, with labelled controls (axe: no serious violations).
15. The card renders in both the sections view (honouring `getGridOptions`) and the masonry view, and follows light and dark themes.

## Integration changes (summary)

- `preview_set_schedule`: add `changes` and `base_sha256`; keep the whole-schedule `schedule` field for agents. Add Python validation, application of the changes and stamping, plus `stale` and per-change errors in the response.
- `sensor.<x>_schedule`: add a `config_entry_id` attribute.
- `async_setup`: the static path and `add_extra_js_url` with a version query. Manifest dependencies: `frontend` and `http`.
- An INFO log line per preview, without the key.
- Tests for criteria 2, 3, 7–11.

## Open questions for stakeholders

1. `touched_tzo`: copy NLE's hard-coded value, or use HA's local offset?
2. Should the read-only ribbon also be shown to non-admin household members? (Assumed yes.)
3. Is a later full-screen panel wanted at all, or is the in-card editor the end state?

## What is already strong

- All three share a pure `model.ts` and committed bundles, so users need no build step.
- A's list mode and its rule "layout depends on the card width, not the viewport" are the right primitives.
- The integration already has `strict_diff`, `sent: false` and the no-key tests. The invariant work extends them; nothing has to be invented.
