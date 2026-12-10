<!-- Written by design agent d2 and returned as text because subagents could not write report files. Saved verbatim by the orchestrator, unedited, from the agent's own message. -->

# Loupe: a heating schedule you can pick up and stretch

Prototype: `index.html` in this folder (serve the folder statically, e.g. `python3 -m http.server 8762`, then open `http://127.0.0.1:8762/`). Optional URL parameters: `?w=560` (card width), `?override`, `?wd=2&t=67200` (time "now").
Source: `src/card.ts` (the card), `src/springs.ts` (motion), `src/demo.ts` (mock HA host, mock preview service). Build: `node build.mjs`. Screens and frame sequences: `node shoot.mjs`, `node shoot-copy.mjs` → `shots/`.

## 1. Directions explored

**A. Loupe: ribbons that unfold into a curve (chosen).** The week is seven heat ribbons you can read at a glance. Tap a day and it unfolds into a step curve with dots; the other days shrink to thin strips but stay visible. Hold a dot and it swells into a bubble showing the value; slide slowly to change it. Slide sideways and the hours around your finger magnify, so 15 minutes is always a comfortable distance, even on a 320 px card.

**B. Clock dial.** Each day is a 24 h ring with beads; drag along the ring to change the time, drag outwards to change the temperature. It looks lovely in a mock-up. I rejected it: radial temperature on a phone-sized ring gives about 5 px per 0.5 °C. Angular time drags get twitchy near the centre. A wide desktop card wastes most of its width. And seven dials can't be compared the way seven stacked rows can.

**C. Period cards.** A vertical list of "06:30–08:30 · 21°" cards, Wallet-style. Tap one and it expands into steppers; drag its edges to resize. It is the most accessible and the most robust, but it hides the shape of the day, and the shape is what people think in ("warm mornings, cool afternoons"). Not discarded: it became the inspector and the keyboard path inside A.

**D. Paintable heat map.** A 7 × 96 grid where you pick a temperature and brush over the hours. Fun, but brushing creates setpoints wholesale: it turns into a flood of add/delete operations. You have to pick a temperature mode before painting. And 15-minute cells are about 3 px wide on a phone.

**E. One continuous 168-hour scroller.** The whole week as a horizontally scrolling timeline. Rejected: horizontal scrolling fights the dashboard's own scrolling and the WebView's back-swipe, and you lose the Monday-to-Sunday comparison.

A won because it is the only direction where the same object works at three sizes. The overview answers "what happens this week?", the curve answers "what happens today?", and the magnified loupe answers "exactly when?". Each grows when you need it and shrinks when you don't, which is the Flash-era feeling the person described.

## 2. The idea, as the person experiences it

**At rest.** A big room temperature ("20.4°"). A chip says what the heating is doing ("Heating to 21.5°, then 17° at 22:30"). When a manual override is active the chip reads "Held at 23°", breathes gently, and says what the schedule wanted. Below are seven rounded ribbons, coloured from cool blue through pale amber to warm red, with the temperatures written inside wherever there's room. A thin line marks "now" on today's ribbon. Edited days get a blue dot. Days with a data problem get a red "!" (see §4).

**Tapping a day.** The row grows with a slight springy overshoot. Its ribbon fades and squashes away, and the curve *rises out of a flat line*: the temperatures spring from the middle to their real heights, so you see the ribbon become a graph. The other six days collapse to 14 px strips, still visible and still tappable. `shots/02-phone-open-*.png` show this, slowed 4× for capture.

**Holding a dot.** The dot swells, and a coloured bubble pops out above your finger (where your finger can't hide it) with the temperature in large type and the time below. The bubble's colour follows the temperature as it changes.

- **Up/down** changes the temperature at a deliberately slow gearing: 26 px of finger travel per 0.5 °C on touch (14 px with a mouse). A step only changes once you are 65 % of the way into the next one, so a trembling finger can't flicker between 20.5 and 21. Android gives a 4 ms haptic tick per step. You can watch the curve, its fill and the ribbon below all move together. See `04-phone-drag-temp-*.png`: an 80 px slide becomes exactly +1.5 °C.
- **Sideways** locks to time. The axis is chosen once, after 9 px of travel, so a temperature drag never nudges the time. If the card is narrow, the chart zooms (springily) to a window where 15 min = 18 px, centred on the dot. The hour labels re-tick to 30-minute marks, and the window pans along if you push past its edge. When you let go it zooms back out to the full day. See `06-phone-drag-time-*.png`. On a wide tablet card it doesn't zoom, because it doesn't need to.
- A **short tap** selects the dot. The inspector folds open below with two pill steppers (time −/+ and temperature −/+). Holding a stepper repeats, slowly at first, which is the "keep it down and it slowly increases" behaviour the person asked for, in button form.

**Adding.** Tap empty chart space and a hollow ghost dot pops in at that time, taking the temperature already in effect. The inspector offers −/+ and **Add**. The new step grows out of the line it was placed on (`08`–`10`). "Add setpoint" in the idle inspector does the same without precision tapping.

**Deleting.** The step sinks back to the level before it and fades out, rather than vanishing (`61-delete-sink-*.png`).

**Changing day.** Swipe the chart sideways, or use ‹ ›. The next day's curve *morphs out of* the current one, dot by dot (`60-morph-swipe-*.png`), so you can see the difference between Tuesday and Wednesday.

**Copy day.** "Copy day to…" turns into a row of day toggles, then **Copy**. One Undo reverts the whole copy.

**Review.** As soon as there is a change, a bar folds in at the bottom: "3 changes · Undo · Review". Review unfolds a plain-language diff ("Mon 17:00 21.5° → 23°", additions in green, removals in red) and states that nothing is sent. **Preview request** calls the preview service and shows what the thermostat would receive (`11-phone-review.png`; mocked here). That is the end of the road.

## 3. How to build it in this setting

**What the prototype already is.** It is a Lit 3 custom element in TypeScript that imports `frontend/src/model.ts` unchanged. Every edit is a `set_temp` / `move` / `add` / `delete` op, validated by `applyOp` before it is accepted. The card keeps `ops[]` and derives `working = applyOps(base, ops)`. A drag in progress is a single provisional op layered on top (`view()`), so the preview, the diff and the would-be request always agree with what you see. Repeated nudges of the same property of the same setpoint are merged into one op. Undo works per user action, not per op.

**Motion without Framer Motion.** Framer Motion is React-only, and "motion" (its vanilla successor) costs about 2.5 KB gzip for `animate()` before springs. Instead there is one 60-line spring integrator (`springs.ts`, **0.7 KB gzip**). A single `requestAnimationFrame` loop drives every number the chart draws: dot times and temperatures, zoom window, y-domain, and the unfold. The loop stops when everything has settled. Layout-level motion (rows growing, panels folding, bubbles popping) is plain CSS transitions with an overshooting `cubic-bezier(.22,1.25,.36,1)`. Panels use `grid-template-rows: 0fr → 1fr`, so they animate to their natural height without measuring. Under `prefers-reduced-motion`, springs jump to their targets and every CSS transition and animation is zeroed. `shots/21-dark-reduced-open-50ms.png` shows the day fully open 50 ms after the tap.

**Responsiveness** follows the card's own width (`ResizeObserver`), not the screen: chart height 210, 250 or 290 px; tick density; whether temperatures are printed inside ribbon blocks; whether the time loupe zooms; header layout. Verified at 320, 390, 560 and 980 px.

**Theme.** Only HA variables are used (`--primary-text-color`, `--secondary-text-color`, `--card-background-color`/`--ha-card-background`, `--divider-color`, `--primary-color`, `--error-color`, `--success-color`, `--ha-card-*`). The heat ramp is the same in both themes. Tints use `color-mix()`.

**Accessibility.**
- Each day row is a button with `aria-expanded` and a spoken summary of its setpoints.
- Each dot is a `role="slider"` with `aria-valuetext`, for example "From 06:30, 21 degrees. Up and down change temperature…".
- Keys: ↑/↓ change the temperature by ±0.5; ←/→ move the time by ±15 min (Shift: ±1 h); Delete removes the dot; Esc deselects.
- A polite live region announces every step, including during touch drags.
- Every button, stepper, pill and dot is at least 44 px. The 14 px collapsed strips are a visual extra; ‹ › are the real 44 px controls.
- Verified with the keyboard alone in Playwright: Tab → Enter → Tab ×4 → ↑↑↑ →→ produced exactly `set_temp 22.5` + `move 07:00`.

**Size** (esbuild, minified, gzip -9):

| Part | gzip |
|---|---|
| Lit 3 + `repeat` directive | 6.9 KB |
| `model.ts` (unchanged) | 2.3 KB |
| Card code, of which CSS ≈ 2.8 KB and springs 0.7 KB | ≈ 9.9 KB |
| **Whole card bundle (`dist/card.js`)** | **19.1 KB** |

The card is about 7 KB heavier than today's 12 KB, with no new dependency. The money goes to motion (≈ 1.5 KB), the loupe/drag model (≈ 1.5 KB), the inspector, review and copy UI, and the CSS. Ways to win some back if needed:
- drop `repeat` (~0.4 KB) by keying dots manually;
- share CSS with the existing card;
- lazy-load the review sheet and copy panel with a dynamic `import()`. HA serves custom cards as ES modules, so the editor could load on first tap and the at-rest card would stay near today's size.

**Wiring to HA (not done here).**
- `base` comes from wherever the current card reads the schedule.
- `live` comes from the climate entity (`current_temperature`, `temperature`, an override attribute) plus `hass.config.time_zone` through `zonedNow`.
- `preview` becomes `hass.callService(domain, "<preview service>", { ops }, undefined, false, true)` (with `return_response`).
- `touched_*` is stamped server-side; the card passes zeros.

## 4. Risks and what I could not verify

- **The sample data has a trap.** Saturday and Sunday each have two setpoints at 12:00. `model.ts` validates the whole day after every op, so *any* edit to those days is refused until one twin is gone. The card handles this:
  - it marks the day with "!" and draws the doubled dot as a stacked pair;
  - it turns a refused edit into plain words ("Saturday has two setpoints at 12:00. Tap the doubled dot and keep one first.");
  - tapping the doubled dot offers "Keep 20.5° / Keep 19°";
  - Copy-to orders its deletes so the twins go first, and copying onto Saturday works.

  Whether the real device treats the second twin as dead or as live is unknown, and that matters for which one to suggest keeping.
- **Touch adjustment.** In mobile emulation, Chromium snapped a tap 24 px from a dot onto that dot (fuzzy hit-testing for touch). Android WebViews do the same, so tapping to add *near* an existing dot on a phone can select the dot instead. "Add setpoint" and dragging the ghost's time with −/+ are the fallbacks; a long-press-to-add would also avoid it.
- **Real devices.** Everything was driven in Chromium (CDP touch events, so the card really saw `pointerType: "touch"`). Not tested: iOS WKWebView (pointer capture, `touch-action: none` on dots inside nested shadow roots, the edge back-swipe vs. the chart swipe), wall-tablet performance (row height transitions cause layout; fine in Chromium on a Mac, unknown on a slow kiosk), and the real HA shadow nesting and grid (mocked with two shadow roots).
- **VoiceOver on iOS** does not reliably send swipe-up/down to custom `role="slider"` elements. The inspector's buttons are the dependable path there. A hidden `<input type="range">` per dot would be more robust and cost about 0.3 KB.
- **Platform features**: `color-mix()` needs iOS 16.2 or Chrome 111; animating `grid-template-rows` needs Safari 16 or Chrome 107. Older WebViews get instant folds and flat tints, which is functional but less pretty. SVG gradient and clip `url(#id)` references inside shadow DOM work in Chromium and recent WebKit; older WebKit has had bugs here.
- **`navigator.vibrate`** does nothing on iOS; haptics there would need the companion app's own bridge (`haptic` events), which I didn't wire.
- **The gearing numbers** (26 px per 0.5 °C, 65 % hysteresis, 18 px per 15 min, 9 px axis lock) are first guesses tuned with a mouse and emulated touch, not with a thumb on glass. They are constants at the top of `card.ts`.
- **The preview** is mocked (`src/demo.ts`). The real service's response shape will differ, and the card just pretty-prints whatever comes back.