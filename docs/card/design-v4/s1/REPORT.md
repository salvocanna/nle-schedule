# s1 — "The strip that grows into a chart"

Prototype: `index.html` (one self-contained file, no network requests), served by any static server. It is a stand-in dashboard with a width slider, a light/dark switch and an override toggle; `?w=300&theme=dark&now=1:07:10` sets them from the URL.

## The idea, as the person would experience it

**The week at a glance.** The header is a warm orb in the colour of the current target. While the room is below target, its flame flickers and its glow breathes (compositor-only CSS, off under reduced motion), and the card's top edge is washed in the same colour. Beside it: "Heating to 21.0°" (plus ", then 18.5° at 08:30" on wider cards) and the room temperature in large type. Below are seven rows, each a strip of rounded, temperature-coloured pills with the values inside. Today's name is highlighted and a pin marks "now".

**Tap a day: its strip grows into the day.** The other rows slide away and fade. The tapped strip stretches into a chart, the gaps between its pills close, and its blocks sink into a step line drawn in each period's colour. The bubbles pop in left to right with a slight overshoot; the stagger is derived from the morph spring, so it reverses if you go back mid-flight. Behind the chart is a faint sky: night indigo, a peach dawn, pale day, a pink dusk. It follows zoom and day swipes. No cut, no page change: the same object gets bigger. "‹ Week" (or Esc) shrinks it back into its row. Tapping another row mid-shrink re-routes it there.

**Tap a bubble: it is picked up.** It grows, gets a ring, and shows its time in a tooltip. If its neighbours are crowded (on a 300 px card, 13:30 and 15:15 are 20 px apart), the chart zooms sideways around it until each neighbour is at least 52 px away. Below the chart: −/+ steppers for time and temperature, then Delete, Add and ‹ › between points.

**Slide it.** On a picked-up bubble, slide up or down to change temperature and left or right to change time. The first 8 px lock the axis. The bubble stays exactly under the finger; the step line follows in clean 0.5 °C or 15-minute steps, one tick (haptic where available) per step. It takes 16 px of travel per 0.5 °C and 11 px per 15 minutes, whatever the card width: on narrow cards the chart zooms in while you drag so that this holds. A dashed guide runs from the dragged bubble to the axis it is changing. Limits feel like rubber: the bubble resists past 9 °C/32 °C or past a neighbour, with a bump. On release the bubble springs onto the line, carrying the finger's speed.

**Without picking up first:**
- A sideways slide on any bubble moves its time straight away.
- A vertical swipe that starts on a bubble that isn't picked up scrolls the page.
- Press and hold a bubble (320 ms, tremble allowed) to pick it up and slide in one go, as in the vendor dashboard the person liked.
- Press and hold empty chart to add a point there (a soft ring spreads from the finger), already picked up, so the same touch can set its temperature.

**Other days.** Swipe sideways on empty chart or the title, or use ‹ ›; the days follow the finger and settle with the release speed.

**Ending in a preview.** The bar at the bottom counts changes and offers Undo and Preview. Preview opens a sheet that grows from the button. For each changed day it shows the old strip, faded, above the new one, then the change list, then (folded) the exact operations (`set_temp`, `move`, `add`, `delete`) that would be passed to the Home Assistant preview service. "Preview only. Nothing is sent to the thermostat."

## How each quality-bar item is met (measured)

Setup: Playwright, 390×844 at 3× pixels. Chromium (Chrome for Testing 1255, headless) gets real touch events via CDP, so its own scroll arbitration and `touch-action` apply, with **4× CPU throttling**, 3 runs (worst-of-3 below). WebKit (webkit-2388) has no touch-injection or throttling API, so it gets synthetic `PointerEvent`s. Scripts: `measure/feel.mjs`. Raw results: `results/*.json`. Table: `results/SUMMARY.md`.

**Direct manipulation (finger-to-pixel lag)**
- Lag = bubble centre minus latest finger position, relative to their touch-down offset.
- Slow vertical slide (120 px at about 60 px/s): Chromium median and max 0 px over 327 frames; WebKit 0.88 px (sub-pixel rounding).
- Time drag: median 0 px, max 2.2 px (Chromium); max 1.35 px (WebKit).
- Before the axis is decided (first 8 px) the bubble follows with a soft start, exactly 1:1 by 8 px, so tremble doesn't wiggle it and the lock makes no jump. Pre-lock deviation ≤2 px.
- Largest frame-to-frame jump the finger didn't make: 0.88 px (slide), 2 px (hold-then-slide).
- No smoothing filter sits between finger and bubble.

**Intent, not noise**
- Tap with 2 px jitter: selects, values unchanged (both engines).
- Trembling finger, ±3 px for 1.5 s on a picked-up bubble: no value change; visual wobble ≤2.2 px.
- Slow slide: exactly 7 changes, all −0.5 °C (21.5 → 18). The first comes after 0.7 step of travel, then one every 16 px. The 0.7 is hysteresis: going back needs about 0.5 step, so resting on a boundary never flickers.
- Time slide (100 px): 6 changes, all +15 min.
- Fast flick (25 px/event): some events jump 1.0 °C (the value tracks the finger), still on the 0.5 grid.
- Vertical scroll starting on a bubble that isn't picked up (real touch, Chromium): the page scrolled 196–199 px across runs, values and selection unchanged. Starting on empty chart: 190–195 px.
- Hold-then-slide on a bubble: the page did not scroll (0 px), and the value took 4 clean steps.
- The deliberate exception: a picked-up bubble (one ringed 44 px target) owns vertical moves.

**Interruptible motion.** Every animated value is a spring that keeps position and velocity when retargeted: morph, zoom, pan, day position, sheet, every bubble's offset/scale/temperature/time, and the tooltip.
- Open → back at 70 % (velocity +4.3/s): it decelerates and reverses. Largest per-frame progress change 0.10 (the open animation's own peak speed).
- Closing at 24 % → tap another day: the chart re-routes to the new row through an additive offset spring. Max movement 7.35 px/frame, no jump.
- Selection zoom (k = 2.0, still moving) → tap another point: max movement of any bubble 3.3 px/frame.
- Sheet open → close at 66 %: it carries on for one frame, then reverses smoothly (largest step 0.09 per frame).
- Grabbing a bubble during its release spring (offset −11 px, 114 px/s): it stops dead under the finger; lag 0 px from the next frame.

**60 fps**
- Chromium, 4× throttle, every scenario × 3 runs: worst rAF interval 16.8 ms, zero frames over 20 ms.
- The card's own per-frame work: p95 ≤4.4 ms, max 6 ms, throttled.
- WebKit (unthrottled): worst 29 ms, 3 frames over 20 ms (first frame of the open, and one each in the two slow drags); reduced motion: worst 33 ms, 6 frames. Before the visual polish it was 21 ms and 1 frame, so the gradients and glows cost WebKit some paint time. The card's own work stayed ≤7 ms. Replacing an SVG mask with per-block gradients halved the open's first frame (54 → 26 ms).
- An earlier Chromium run of the polished build had two ~110 ms frames with no script, style or layout attributed; they did not recur in the final three runs.
- Only `transform` and `opacity` change on HTML elements; the chart is one SVG whose paths are rewritten each frame. Card height is fixed per width class, so no frame re-lays out the dashboard.

**Feedback**
- Every step: a haptic tick, a bubble "pop" and new text. Pick-up and snap-in: a stronger tick and a scale change. Limits: a double bump and rubber-band resistance. Day changes: a tick.
- Haptics: `navigator.vibrate` on Android; on iOS, the system switch haptic (a hidden `<input type=checkbox switch>`). Visual feedback is always present.

**Responsive**
- Layout follows the card's own width (`ResizeObserver`): under 420 px, 46 px rows and a 176 px chart; up to 700 px, 220 px; wider, 250 px.
- Gain floors and selection zoom keep the feel identical at every width.
- Screenshots at 300 px, 390 px dark, 844×390 landscape and a 900 px desktop column: `results/shots/`.

**Accessibility**
- Rows and buttons are real buttons, and every touch target is ≥44 px.
- Bubbles are `role="slider"`, with `aria-valuetext` like "From 06:45, 22.0°". Keys: ↑/↓ for ±0.5 °C, ←/→ for ±15 min (Shift for an hour), Delete, Insert, PageUp/PageDown between points, Esc to go back. Changes are announced in a live region.
- Measured: the keyboard-only scenario changed 06:30/21 to 06:45/22, and two Escapes returned to the week.
- `prefers-reduced-motion`: critically damped springs, a crossfade instead of the strip-to-chart flight, no pop-in, flicker or ripple. Drags are unchanged.
- Theme: only HA theme variables; the temperature ramp is shared by both themes, with dark text on the bubbles.

**Correctness of the output**
- Edits live in a working copy keyed by stable ids. On Preview they become ops: deletes, then moves (ordered so none crosses a neighbour), then temperatures, then adds, validated with `applyOps` from `model.ts`.
- Fuzz test (`measure/run-ops-fuzz.mjs`): **3,000/3,000** random edit sessions produced ops that apply cleanly and reproduce the edited week.

## Libraries and size

- **No runtime libraries.** The animation layer is about 110 lines of my own (`src/spring.ts`): a semi-implicit spring with 4 ms sub-steps and a single rAF loop that sleeps when nothing moves.
- Framer Motion is React-only; a vanilla library would add weight without the frame-level control needed here.
- `dist/card.js` (the card alone, including `model.ts` and the CSS): 59.5 KB minified, **19.5 KB gzip**, against about 12 KB for today's card. The visual polish added about 2.8 KB gzip.
- `index.html` (card plus the demo harness, one file): **21.3 KB gzip**.
- Build: `node build.mjs`, using the esbuild already in `frontend/node_modules`. Nothing was installed.

## Directions I rejected

- **Dragging at chart scale.** A 300 px card gives about 2.9 px per 15 minutes and 8 px per 0.5 °C: the old card's oversensitivity. Fixed gains with zoom-while-dragging fix it.
- **A detached "tape" or dial for the value.** The finger would drag a different object than the one it touched.
- **Vertical drag on any bubble immediately (`touch-action: none` everywhere).** This hijacks page scroll.
- **Animating card height.** Content below the card would jump, or the dashboard would re-lay out every frame. The height is constant per width class; week and day both fit.
- **Per-element CSS transitions.** They can't be retargeted with velocity or driven by a finger.

## Risks and what I could not verify

- **No real iOS touch** (Simulator access went unanswered; the host was swapping). Unverified on iOS, and first to try on the person's phone: that `preventDefault()` after the 320 ms hold stops the scroll (Chromium: yes), the switch haptic in the companion app, and long-press callout suppression.
- **WebKit gesture arbitration is untested**: synthetic pointer events cover rendering, timing and logic, not scroll-versus-drag decisions.
- **Headless frame timing is not a phone.** The card's own cost (≤6 ms per frame, throttled) is the more portable number.
- **Initial tap among overlapping bubbles.** At 300 px some bubbles overlap before selection; the nearest wins, so a first tap can pick the wrong neighbour. The zoom and ‹ › make recovery easy.
- **Landscape phones** (390 px tall): the day view (about 560 px) needs some page scroll.
- **Not wired to Home Assistant yet.** No `hass` object or preview-service call; room temperature and override are demo data. `RANGE` setpoints would be shown but not edited.
- **No copy-day in the UI** yet.
