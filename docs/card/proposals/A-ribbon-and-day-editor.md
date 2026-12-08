# Proposal A: week ribbon + adaptive single-day editor

## Concept
There are two views and two jobs: **glance** and **edit**.
- **Overview, all widths:** 7 horizontal strips, starting today. Each strip is coloured by temperature on a cool→warm scale taken from HA theme variables.
  - A vertical "now" line, with the next change marked by a pulse.
  - Labels render only on segments wider than about 34 px. Tapping a segment shows a tooltip with the exact value and times.
  - Header line: "Now 21.5° until 17:45 → 22° · override active" when the climate target differs from the scheduled one.
- **Day editor:** tap a day strip to open it. The layout depends on the *card* width (ResizeObserver / container queries), not the viewport.
  - **< 600 px (phone):** a vertical, scrollable 24 h timeline at 64 px/h, opened scrolled to now (or 06:00 for future days).
    - Each period is a full-width block coloured by temperature, with a big label.
    - Drag a block's top-edge handle (44 px hit area) to move its setpoint. It snaps to 15 min, is clamped between neighbours, and a live time bubble follows the finger.
    - Tap a block to open a bottom sheet with a time stepper (±15 min), temperature ±0.5° buttons, a wheel/slider, and Delete.
    - Swipe left or right on the header to change day.
    - A "+" button, or long-pressing empty space, adds a setpoint.
  - **≥ 600 px (tablet/desktop):** a horizontal step chart for the day (x = time, y = temperature), with the week ribbon kept above.
    - Points drag in 2D: x = time with 15-min snap, y = temperature with 0.5° snap.
    - Keyboard: arrows move the focused point by one step; Delete removes it.
    - Hovering a point shows the exact raw value.
- **List mode toggle (all widths):** rows like `07:45 · 21.5° [−][+]` with an inline time picker. This is the accessible, precise fallback, and the default under 320 px.
- **Copy day to…** a multi-select of days. **Undo/redo** stack. **Discard.**
- **Review changes:** a sheet with a human diff ("Tue 17:45 21.8 → 22.5", "Wed + 06:30 20°"), the would-send PUT (collapsible JSON), and a "nothing sent" banner.

## Motion
- FLIP for blocks and points moving on reflow or undo.
- The sheet slides with a spring-like ease, and the ribbon cross-fades into the day editor (shared-element style).
- The `prefers-reduced-motion` setting turns all of it into instant changes.

## Tech
- **Lit 3 + TypeScript, bundled by esbuild** into `custom_components/nle_schedule/frontend/nle-schedule-card.js`. The bundle is committed, so there is no build step for users.
- The integration registers a static path and `add_extra_js_url`, so it loads automatically. The card appears in the card picker through `window.customCards`.
- Pointer Events, with `touch-action: pan-y` on the timeline so vertical scroll stays native. A drag starts only from a handle, or after a 300 ms hold elsewhere.
- Pure `model.ts` holds the parsing, the period computation, edit operations (immutable), validation, and a diff against the original. Edited entries get `touched_at = now`, `touched_by = 1` and the local `touched_tzo`. Untouched entries are copied by reference, so they stay byte-identical.
- Uses HA theme variables and `ha-card`.

## Testing
- `node --test` (or vitest) on `model.ts`: snapping, clamping, validation and the untouched-entries invariant (a property-style test over random edits).
- Playwright at 280/360/768/1280 px against a static harness page that mocks `hass`: screenshots, a touch drag, keyboard edit, and that the review sheet calls the service with the expected payload.

## Risks
- Two editor layouts mean twice the UI code.
- Drag vs scroll conflicts on the phone.
- A step chart with 9 points in a 60-min cluster at 768 px is about 32 px/h, which is tight but fine for a mouse.
