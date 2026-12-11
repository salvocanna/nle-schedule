# Port of the combined design into the real card (integration 0.3.0)

## What changed

- **`frontend/src/card.ts`** is now the combined design. It is a plain custom element (no Lit) in shadow DOM: the s2 ring heading on s1's day bars, the strip→chart morph, and in-place chart editing. Data comes from Home Assistant as before:
  - the schedule: the sensor's `attributes.days`, keyed by `attributes.sha256`;
  - live state from `climate_entity`: `current_temperature` (inside), `temperature` (target), `hvac_action` (heating or holding);
  - "now" from `zonedNow(…, hass.config.time_zone)`.
  - Override = the climate target differs from the *stored* schedule's temperature for now, as before. The heading shows "Manual override", the live target and "schedule N°".
  - Config options are unchanged (`entity`, `climate_entity`, `title`), as are `getStubConfig`, the grid options and the `customCards` entry. The title default is "Heating".
- **Edits** become model.ts `EditOp`s (`work.ts` `opsFor`: deletes, then non-crossing moves, then temperatures, then adds). "Preview" calls `nle_schedule.preview_set_schedule` with `config_entry_id`, `changes` and `base_sha256`, exactly like editor.ts. The sheet shows:
  - before/after strips and the change list;
  - "nothing was sent";
  - the byte-identical check (server `changed_entries` vs local keys);
  - `would_send` (method, path, bytes, sha, pretty body);
  - for a stale result, "Start over from the latest schedule".
  No other service call exists, and nothing writes to the thermostat.
- **List editor (`editor.ts`) is unchanged** and opens from the pencil button in the heading, on the open day or today. The pencil is disabled while inline edits are pending, so the two editors never hold competing edits.
- **Non-admins** get a read-only card: the days don't open, and there is no pencil and no bar.
- **Device schedule changes while editing:** if edits are pending or a finger is down, the new schedule is held back. The preview then reports stale, and "Start over" loads it. Otherwise the card adopts it at once.
- **Size split:** `edit.ts` (gestures, inspector actions, keyboard, undo, sheet and service call, haptics) is a lazy chunk. It is installed onto the card's prototype on the first day tap, or when the browser is idle; that idle point also runs the WebKit pre-warm. `ui.ts` holds the shared helpers. Two further changes:
  - `build.mjs` squeezes the CSS template at build time;
  - `build.mjs` counts `chunks/edit-*` as lazy, alongside `chunks/editor-*`.
- **Fixes found while porting:**
  - Springs now run on one animator per card, so several cards on a dashboard don't drive each other.
  - The card's Escape handling ignores keys from inside the list-editor dialog. It had stopped Escape closing it.
  - The reduced-motion listener is installed only once; HA re-attaches cards.
  - The inside temperature is smaller on narrow cards (it touched the ring at 360 px).
- **E2E** (`e2e/run.mjs`, `harness.ts`, `index.html`) were rewritten for the new UI (23 checks). They cover:
  - the glance at 280/360/768/1280;
  - an inline edit → preview service call (asserts `entry1`, `base_sha256`, ops, nothing sent, byte-identical, undo);
  - non-admin, override, stale with start over, dark theme, reduced motion, Escape focus return, and the pencil lock;
  - the existing list-editor tests, now opened from the pencil.
- `custom_components/nle_schedule/manifest.json` is now **0.3.0**.

## Sizes (gzip, from the build)

| file | bytes |
|---|---|
| `nle-schedule-card.js` (entry) | 15,511 |
| shared chunks loaded with it (model; spring/work/ui) | 2,564 + 2,238 |
| **card, eager total** | **20,313** (budget 20,480) |
| `chunks/edit-*` (inline editing, lazy) | 5,301 |
| `chunks/editor-*` (list editor with Lit, lazy) | 15,425 |
| **lazy total** | **20,726** (budget 35,840) |

## Feel, measured on the built card

Harness: `measure/real.html`. It mounts `custom_components/nle_schedule/frontend/nle-schedule-card.js` with `sample-schedule.json`, a mock hass and the prototype's page shell. Run it with `PAGE=… OUT=real-… node measure/feel.mjs`. Raw results are in `results/real-*.json` and `results/SUMMARY-real.md`. The viewport is 390×844 at 3×, with Chromium CPU throttled 4×.

| | Chromium ×3 | Chromium reduced | WebKit ×3 | WebKit reduced |
|---|---|---|---|---|
| worst frame | 16.8 ms | 16.8 ms | 21 / 21 / 23 ms | 28 ms |
| frames > 20 ms | 0 | 0 | 1 / 1 / 2 | 3 |
| card render p95 / max | ≤ 4 / 5.4 ms | 1.5 / 5.8 ms | ≤ 4 / 5 ms | 4 / 5 ms |
| finger lag temp / time (max) | 0 / 2.23 px | 0 / 2.23 px | ≤ 0.88 / 1.35 px | 0.88 / 1.35 px |
| steps temp / time / hold | 7 / 6 / 4 | same | same | same |
| scroll from point / background / hold-slide | 191–194 / 191–195 / 0 px | 194 / 193 / 0 | n/a (synthetic events) | n/a |
| interrupts: chart move / zoom / sheet per frame | 7.34 px / ≤ 3.34 px / ≤ 0.093 | 0 / 4.49 / 0.111 | ≤ 7.77 / ≤ 3.1 / ≤ 0.106 | 0 / 4.16 / 0.121 |
| keyboard-only, ops valid via the service | pass | pass | pass | pass |

This matches the combined prototype within noise: Chromium identical, WebKit 20–25 ms worst before. The WebKit first open is 20–22 ms (19 ms in most prototype runs), and 28 ms once with reduced motion.

## Not verified

- **Not tested inside a real Home Assistant.** Not checked: a real theme, `ha-card` styling hooks such as `--ha-card-box-shadow`, the sections-view grid, or HA's own card editor UI (`getConfigElement`; the old card had none either).
- **Real `hvac_action` values** beyond "heating" are assumed to mean holding. The heating flag falls back to room < target when the entity reports no action.
- **Touch only in emulation.** No real phone was used: Chromium uses CDP touch, and WebKit uses synthetic pointer events, so its page-scroll numbers are not meaningful. The remaining WebKit spikes are still attributed to the harness's synthetic events, not proven.
- **First tap before the edit chunk has loaded:** if a finger or key acts on the chart in the first moments before the lazy chunk arrives, it is ignored. The chunk is normally prefetched when idle.
- **The `diff` key-reuse bug is not fixed.** `nextKey` and Python `apply_edit` both use max+1, so a delete plus an add can reuse a key and count as one change. Fixing only the display would break the byte-identical check against the server's `changed_entries`. A fix needs both sides, so it was left alone, and model.ts is unchanged.
