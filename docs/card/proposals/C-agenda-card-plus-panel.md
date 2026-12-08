# Proposal C: compact agenda card + full-screen editor panel (HA-native)

## Concept
Split by surface. Dashboard cards are small and shared, and editing wants space.
- **Card (read-mostly, every width):** an agenda for upcoming events.
  - **Now:** a large current scheduled temperature, the time it holds until, and the next one. An override badge appears when the climate target ≠ scheduled.
  - **Today / Tomorrow / the next 5 days:** each a row with a compact sparkline (a 24 h mini step chart, 32 px tall), min/max, and the number of changes.
  - Tapping a row expands it in place (animated height) to a list of that day's setpoints: `07:45 21.5°`.
  - At 280 px the sparkline hides and the row shows "5 changes · 18–22°".
  - An "Edit schedule" button opens the panel.
- **Editor = a sidebar panel** (`panel_custom`, "Heating schedule"), registered by the integration, which needs no YAML. It is full screen on every device.
  - **Phone:** a day picker (a segmented, scrollable chip row) above a large vertical timeline, the same block idea as Proposal A, with the full screen height available.
  - **Desktop:** the full week as 7 columns (Mon→Sun, or rolling) on a vertical time axis, like Google Calendar's week view, at about 40 px/h with a sticky hours gutter. Setpoints are bands between change lines.
    - Drag a change line up or down to retime it.
    - Click a band to open a side inspector with the temperature, Delete, and "copy to days".
  - Editing controls use **HA's own components** where possible (`ha-textfield`, `ha-select`, `ha-dialog`, `ha-icon-button`) for a native look and accessibility. These are internal and unversioned, so wrap them and fall back to native inputs.
  - A **review drawer** shows the diff and the would-send PUT, with a "Nothing will be sent in this version" banner.
- **Deep link:** the card's Edit button goes to `/nle-schedule?day=<n>`.

## Motion
- The card's rows expand and collapse with height and opacity transitions.
- Panel day switching is a horizontal slide.
- Lines snap with a short spring.
- Reduced motion is respected.

## Tech
- Lit + TS + esbuild, two entry points: `nle-schedule-card.js` and `nle-schedule-panel.js`. Both bundles are committed.
- The integration registers the panel (`frontend.async_register_built_in_panel` / `panel_custom.async_register_panel`) and the card resource.
- A shared `model.ts`.

## Testing
- Unit tests on the model.
- Playwright for the card at 4 widths, and the panel at 360 and 1280 px.

## Strengths and risks
- The best editing ergonomics, because it gets the whole screen. It is clear about where you glance and where you edit. Dashboard cards stay light.
- Two surfaces to build. Panel registration needs care: admin-only? Ours should require admin, since it edits heating.
- Editing isn't "in the card" as literally requested, though the card does deep-link to it.
- Relying on HA internal components risks breakage on HA upgrades, hence the wrappers.
