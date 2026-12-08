# Proposal B: one zoomable temperature curve (semantic zoom)

## Concept
A single continuous view: the upcoming schedule as a **step-line temperature curve** over time, like a stock chart. Today is on the left and 7 days are available.
- **Zoom is the layout.** Pinch or Ctrl/⌘-scroll, plus zoom buttons. Pan by drag or swipe.
  - **Week level:** the 7-day curve. Day boundaries are labelled, setpoints are small dots, and the area under the curve is shaded by temperature.
  - **Day level:** about 18 h fits the width. Setpoints become 44 px draggable handles, with time and temperature labels.
  - **Hour level:** for fine edits, with 15-min gridlines.
- **Card height adapts to width:** 160 px at 280 px wide, up to 320 px on desktop. On a phone the default zoom shows today's remaining hours plus tomorrow morning ("upcoming"). Double-tap toggles between week and day zoom.
- **Editing happens directly on the curve.**
  - Drag a handle horizontally to change the time and vertically to change the temperature. The axis is chosen by the first 8 px of movement, to avoid diagonal slips.
  - Tap a handle for a popover with exact values, ±, and Delete.
  - Tap the curve between handles to add a setpoint there.
- **Overlays:**
  - the live climate target as a dashed line (shows overrides);
  - room temperature history (last 24 h) as a faint line on the left of "now", from the recorder via `history/stream`, so the past and the future join up in one picture.
- **Review changes:** the curve shows the original as a ghost and the edited version solid, and the diff list sits below.

## Motion
- Zoom and pan use inertia (momentum scrolling) and rubber-band at the edges.
- The curve morphs smoothly when values change (interpolated paths).
- Handles scale up when grabbed.

## Tech
- TypeScript + **custom SVG rendering**, no charting library. An SVG path for the curve and absolutely positioned handle elements. Built with esbuild into a single file.
- Lit is used only as the outer shell.
- Hand-written gesture handling (pinch, pan, drag) with Pointer Events, plus a small transform/scale model (d3-zoom-like, about 300 lines).
- The same pure `model.ts` for edits, validation and diffs.

## Testing
- Unit tests on the model and on the zoom math (domain↔pixels).
- Playwright with touch emulation: pinch (CDP `Input.dispatchTouchEvent`), drag, popover; screenshots at 4 widths and 3 zoom levels.

## Strengths and risks
- One mental model, and it is beautiful. Showing the past (room temperature) next to the future (schedule) is unique and helps judge the schedule.
- Discoverability: pinch and long gestures are hidden, and new users may not find editing.
- Accessibility is hard for a canvas-like SVG. It needs a parallel hidden list for screen readers anyway.
- Custom gesture code is the riskiest part to get right on iOS Safari and in the HA companion app's webview.
- Reading a week at a glance as a curve is weaker than colour strips.
