<!-- Written by design agent d4 and returned as text because subagents could not write report files. Saved verbatim by the orchestrator, unedited, from the agent's own message. -->

# d4: "Unfold"

The week is a wall calendar. Tap a day and it unfolds into its own editor. Every coloured block turns into a row you can grab.

## The idea, as the person would experience it

**At a glance.** The card opens as seven slim columns, Monday to Sunday. Time runs top to bottom, like any phone calendar, and each block is tinted by its temperature: blue for setback, a neutral tone near 18–19 °C, orange for comfort. Today's column has a dot under its name and a line at the current time. The header shows the room temperature, what the thermostat is heating to, the next change ("17° at 22:30"), and a *Manual override* pill when one is active. A phone shows the whole week without horizontal scrolling. On a phone the vertical axis is the long one, and that is where the 24 hours go.

**Unfold.** Tap Wednesday and its column widens to fill the card while the other six shrink away. The card grows taller and the hour ruler fades. Wednesday's blocks don't get swapped for a new screen. Each block is the same element: it stretches into a row, and its colour fill shrinks from full width into a **warmth bar** whose length is the temperature. Bubbles fade in at the end of each bar, a time chip appears on the left, and ⋯ appears on the right. "Click on something, it spawns something else, it becomes bigger as you need it." Tap *‹ Week* (or press Esc, or tap the day's chip again) and everything folds back the same way. The day chips stay at the top, so you can jump straight from Wednesday to Saturday. One column folds while the other unfolds. When the card is wider than about 620 px (desktop or kiosk), the other days don't vanish. They become narrow context strips either side of the open day, still tappable.

Inside a day, row heights are *elastic*. Every period gets at least 58 px, enough for 44 px controls, and the remaining height is shared out by duration. A 15-minute period stays grabbable. The week view stays strictly proportional, which keeps the overview honest. The first row of a day is often the previous evening's setpoint carrying over midnight. It's shown with a dashed bubble and "from Tue", and tapping it opens Tuesday.

**Changing a temperature: the magnifier.** This is my answer to "bubbles … not oversensitive … slowly increase and decrease". Press a bubble and three things happen. The bubble swells. A dark loupe appears *above your finger*, so your finger never covers the number. And the bar's scale **zooms**, from about 12 px per °C to 44 px per °C, with tick marks and degree labels drawn across the row. The time chip and ⋯ fade out so the zoomed scale can use the full row width. Each 0.5 ° step is now 22 px of finger travel. A step also changes only after you pass its midpoint by a further 0.08 °, which is about 3.5 px of hysteresis, so a shaky finger can't make the value flicker. In the test, a finger wobbling ±6 px on a step boundary for 0.6 s produced exactly one value. Hold the finger at the card's edge for 0.4 s and the scale keeps scrolling at 1.2 °C/s, for bigger changes. Let go and the scale springs back to normal. Bars on other rows never move, so the row you're editing is the only thing in motion. Slide back to where you started and no edit is recorded.

**Changing a time.** Press the time chip and slide up or down. Every 20 px is 15 minutes, with the same hysteresis. The loupe shows "09:15 · +45 min", and the rows above and below resize live. Moves are clamped to the setpoint's neighbours, using `moveBounds` from the model.

**Adding and deleting.** ⋯ expands the row in place: it grows taller and a strip of four 44 px buttons slides out (−½°, +½°, Split, Delete). *Split* adds a setpoint in the middle of the period, half a degree warmer. The new row grows out of the middle of the old one, and focus moves to its bubble. *Delete* collapses the row to zero height, and the previous period stretches down to fill the gap. *Copy to…* turns the day chips into toggles, so "copy Monday to Tue–Fri" takes four taps.

**What's pending.** Edits never leave the card. A tray slides up from the bottom: "2 changes, not sent · Undo · Review". The count is the *net* diff, so a split you then delete counts as nothing. *Review* lists the changes in plain words ("Wed 17:00 21.5° → 24°") and offers *Discard all* and *Preview request*. Preview calls the HA preview service and prints its response. That is where the flow ends. Edited blocks get an accent outline in the week view, so after folding back you can see where your changes are.

**The data told me something.** In the sample, Saturday and Sunday each have **two setpoints at 12:00** (20.5° and 19°). The model's `validateDay` rejects *any* edit to such a day except deleting one of the two. The card doesn't hide this. In the week view those days show a red edge at noon, the day view labels both rows "same time", and an edit on that day gets a plain explanation: "This day already has two setpoints at 12:00. Delete one of them first (⋯ → Delete); then edits work again." *Copy to…* onto Saturday fails for the same reason until the duplicate is deleted. That's a limit of the model, and it deserves a decision upstream.

## Directions I explored and rejected

1. **Horizontal timeline lanes with draggable markers**, the reference's shape done well: seven 24 h rows with bubbles on a step curve. It's the obvious answer and it wins on a desktop. But a phone gives 24 hours about 330 px of width, or 14 px per hour, so any marker you can grab with a thumb overlaps its neighbours, and you end up scrolling sideways, which is the complaint about the reference. Rotating time to the vertical axis solves this, and calendars have already taught people to read it.
2. **A radial 24 h dial per day** (a ring of knobs: drag around for time, drag outward for temperature). It's beautiful, fits square kiosk tiles, and invites "spawn and grow" animation. I rejected it because putting temperature on a radius gives poor precision, two-axis gestures on one knob are error-prone, seven small dials are unreadable as a week overview, and a screen reader has nothing natural to announce.
3. **Agenda list with steppers** (each day an expandable list of "06:30 → 21°" rows, ± buttons, no direct manipulation). It's accessible and robust, but it's basically the "functional, not pretty" card again: no picture of the week, and no touch-and-slide.
4. **A thermostat-style jog wheel**: select a period, then turn a big dial for its temperature. It feels great for temperature alone, but it splits "where am I in the week" from "what am I changing" into two screens. Unfold borrows its key idea, a zoomed scale while you hold, inside the row itself.

I picked Unfold because one structure does every job. The overview and the editor are the same elements, so the animation *explains* the change instead of decorating it. The vertical time axis suits phones, and the elastic rows plus the zooming bar give the precise, unhurried touch control the person asked for.

## How to build it in this setting

**Prototype** (`proto/`). A single custom element with a shadow root and no framework. It imports the real `frontend/src/model.ts`, so every edit is an actual `EditOp` passed through `applyOps`/`diff`. Build with `tools/build.sh` (esbuild), serve with `python3 -m http.server 8734 -d proto`, open `/index.html`, and drag the width slider to resize the card live. `tools/drive.mjs` runs everything below, and `tools/sheets.mjs` tiles the frame sequences.

**Motion engine, about 0.5 KB.** A 15-line damped spring (k = 380, damping ratio ≈ 0.8, so there's a hint of overshoot) and a single `requestAnimationFrame` loop that runs only while something is moving. Layout is a pure function of the spring values: column weights `w`, per-column unfold progress `d`, per-row top and height, tray height, loupe, and zoom. Row positions are `lerp(weekGeometry, dayGeometry, d)`, which is why the morph is continuous and can be interrupted. You can tap Saturday halfway through Wednesday's unfold. Rows are keyed by setpoint key, so the element under your finger survives every re-render during a drag. That's the main reason I wrote 60 lines of reconciliation instead of reaching for a library.

**Sizes, measured with esbuild `--minify` and `gzip -9`:**

| piece | gzip |
|---|---|
| prototype card, all of it (UI, motion, CSS, plus the model) | **12.0 KB** |
| of which `model.ts` (already in today's card) | 2.3 KB |
| Lit 3.3.3 (`LitElement`, `html`, `css`) if the production card keeps Lit | 6.0 KB |

A production card should keep Lit for templating. Lit plus this design comes to about **17–18 KB gzip**, roughly +6 KB over today's 12 KB. The prototype shows the design itself costs about 9.7 KB. **Framer Motion: no.** It needs React (about 45 KB gzip) and its own runtime (about 30 KB or more). Those are published figures I couldn't verify offline here. A Motion One / `motion` "mini animate" (published at about 2.5 KB) would work, but it animates CSS properties on elements. My morph interpolates *geometry computed from data* (elastic rows), which a hand-rolled spring does in 0.5 KB and needs no FLIP measurement passes. If the team prefers a library, `motion`'s `animate(value, target, {type: "spring"})` for numbers is the right shape. Weigh it at about 3–5 KB against roughly 40 lines of owned code.

**HA integration notes.** The card uses only HA theme variables (`--primary-text-color`, `--ha-card-background`, `--state-climate-heat-color`/`-cool-color`, `--divider-color`, `--primary-color`, `--error-color`), with fallbacks. A `ResizeObserver` on the card, not the window, drives everything, so the card's width alone sets the layout. Phone, tablet and desktop are the same code path, with one threshold at 620 px. Temperature tints use `color-mix(in oklch, …)` in two legs (cool → neutral → warm), so the midpoint doesn't come out magenta. `getGridOptions` returns `rows: "auto"`, because the card changes height while it animates. The preview goes through `hass.callService(domain, service, {ops}, undefined, false, /*return_response*/ true)` with the service name taken from config. Nothing else is sent.

**Accessibility.** Day chips form a roving-tabindex toolbar (←/→, Home/End). Enter opens a day and focus lands on its heading. Esc closes and returns focus to the chip. Each period is a `listitem` labelled like "06:30 until 08:30, 21°" and contains two `role=slider` controls:
- Temperature: ←/→/↑/↓ change it by 0.5 °, PgUp/PgDn by 2 °.
- Time: ←/→/↑/↓ move it by 15 min, PgUp/PgDn by 1 h.

Delete removes a setpoint. Repeated key presses coalesce into one op, so three presses of ↑ make one `set_temp`. A polite live region announces results, and the error toast uses `role=alert`. The decorative fill, labels and ticks are `aria-hidden`. Every control is at least 44 × 44 px. Under `prefers-reduced-motion`, every spring snaps: the unfold lands in the next frame, the loupe appears without scaling, and the zoom still happens because it's functional, but it's instant.

## Verification (Playwright, Chromium 1228)

The output is in `shots/`, `frames/` (`*-sheet.png` are contact sheets) and `shots/drive-log.txt`.
- **Phone 390 × 844, touch emulation.** Taps, holds and slides are real CDP `Input.dispatchTouchEvent` sequences, so they arrive as `pointerType: touch`. A 110 px slide on the 17:00 bubble gave exactly `{"op":"set_temp","day":"2","key":"3","temp":24}`. A ±6 px wobble produced one value. A 64 px chip slide gave `move` to 09:15. Split produced `add` at 14:30, and delete then made it net zero in the diff.
- **Frame sequences** for unfold, fold, temperature drag, split and delete. They're recorded at 4× slow motion (`card.timeScale = 4`), because screenshots cost about 30 ms each.
- **Dark theme** (`colorScheme: dark`) with override active, including a drag. **Reduced motion:** the grid height went from 220 to 568 px within two frames and didn't change after 800 ms (instant: OK).
- **Desktop 1000 px card** with keyboard-only operation. The log has the tab order, ops and focus return, plus a mouse drag and an ARIA snapshot (`shots/aria-snapshot-desktop-day.txt`). Also checked: a 780 px kiosk card, a 300 px narrow column, and an open day resized to 900 px.

## Risks and what I could not verify

- **Real devices.** I tested no iOS WKWebView, Android WebView or kiosk hardware. Two Safari risks: `color-mix(in oklch)` needs iOS 16.2+ (add a precomputed fallback ramp for older companion apps), and `touch-action: none` on bubbles and chips works with HA's scroll container only in emulation.
- **Scroll vs drag.** Bubbles and chips claim the gesture immediately on press, and the rest of the card leaves vertical scrolling alone (`pan-y`). If thumbs grab bubbles by accident while scrolling, add a 120 ms press-and-hold delay. I left it out because it makes the control feel slower.
- **Vibration.** `navigator.vibrate` gives step ticks on Android only. iOS WebViews have no haptics API.
- **Elastic day heights.** A 9-setpoint day is about 750 px tall on a phone. That's fine in a scrolling dashboard, but it's long in a fixed-height kiosk panel. A "fit" mode with proportional rows and only the active row enlarged would be the next step.
- **Saturday/Sunday duplicates.** It's unknown which of the two 12:00 entries the device actually applies. I deliberately don't claim one.
- **Undo is coarse** (one op at a time, with coalesced temperature edits on the same setpoint). Nothing is sent, so this is low-stakes.
- **The bundle numbers** for Framer Motion, React and `motion` come from published figures, not measurement. Lit and the card were measured here.
- **The 1-frame overflow** visible in the second frame of `frames/unfold-sheet.png` comes from screenshot timing during the slowed recording. I didn't see it live, but I didn't prove it away either.