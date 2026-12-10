<!-- Written by design agent d3 and returned as text because subagents could not write report files. Saved verbatim by the orchestrator, unedited, from the agent's own message. -->

# d3: Rising ribbons

## Exploring first: five directions
1. **Rising ribbons (chosen).** The week is seven thin colour ribbons, deeper orange where warmer. Tap a day and its ribbon grows into a step chart: each band rises to its temperature, bubbles fade in at each setpoint, and the other days slide out of the way. The editing tools grow out of whatever you touched and shrink away when you're done.
2. **Radial day clock.** Each day is a 24-hour ring with setpoints as beads; distance from the centre is the temperature. It is lovely and Flash-like, but on a 300 px card 15 minutes is about 3 px. Rotating a bead is a two-axis gesture that fights page scroll, and seven rings side by side make an unreadable week overview.
3. **List of period cards.** Each day is a list of cards ("06:30–08:30 · 21°"); tapping one opens a large stepper. It is the most accessible option and phone-friendly, but it loses the day's shape (warm morning, dip, warm evening), and it is close to the plain card they already have.
4. **Paint the week (heat-map grid).** A 7 × 96 grid painted with a temperature brush. It is fast for bulk changes, but every painted edge becomes an add or a delete, so one stroke can produce dozens of operations, and precise single edits become fiddly.
5. **One long week chart.** A single scrolling chart from Monday 00:00 to Sunday 24:00, with pinch to zoom. It shows the midnight carry-over honestly, but a phone only ever sees a slice. Sideways scrolling also competes with dragging bubbles sideways, and HA dashboards scroll vertically.

**Why ribbons.** They are the only direction where the overview and the editor are the same thing at two sizes. That is literally the person's own description: "click on something, it spawns something else, it becomes bigger as you need it bigger and smaller as you don't." Every transition reshapes something already on screen; nothing cuts to a new screen. On a 300 px card the overview still reads at a glance, and the editor zooms only when your finger needs it.

## The idea, as the person experiences it
**At rest.** The card shows the room temperature (20.4 °C) and one line: "Heating to 21° · 18.5° at 08:30". If someone has overridden the schedule on the device, a warm chip says "Manual 23° · schedule says 19°, resumes 17:00".
- Below are seven ribbons. Colour intensity shows temperature: one warm hue mixed into the card's own background, so it reads in light and dark themes and never turns muddy in the middle.
- Today's ribbon carries a thin "now" needle.
- On wider cards each band is labelled with its temperature (d01, f01).

**Open a day.** Tap a ribbon or its day label. The ribbon grows over about 0.4 s on a slightly springy curve (a02-strip-expand):
- bands rise to their temperatures and the step line draws itself along the tops;
- bubbles scale in, and the rows below are pushed down;
- tapping another day folds this one while the next one rises, and ‹ › walk through the week.

**Change a temperature.** Put a finger on a bubble and slide slowly up or down (a04-strip-temp-drag).
- The value moves in fixed steps: one 0.5 °C step per 22 px of finger travel, or 14 px with a mouse.
- A 20 % margin means a resting or trembling finger never flickers between two values.
- On Android each step gives a 4 ms vibration.
- A dark read-out ("22.5° · 17:00") floats above the finger, because the finger hides the bubble. The bubble lifts and grows while it is held.

The step size doesn't depend on chart height, so it feels the same on a phone and on a wall tablet. This is the "not oversensitive, let me slowly increase" behaviour the person asked for.

**Move a time.** Slide a bubble sideways (a06-strip-time-drag-lens).
- Direction is locked by your first 9 px of movement, so a time drag never changes the temperature by accident.
- On a narrow card 15 minutes is only about 3 px, so the card zooms the time axis around your finger. A 4-hour window opens with the bubble still under the finger, each 15-minute step becomes about 18 px wide, and the hour labels change from 06/12/18 to 06/07/08/09.
- Let go and it zooms back out to 24 h. A bubble can't pass its neighbours (moveBounds).

**Tap a bubble.** A small panel grows out of the chart under it, with a caret pointing at the bubble (a07-strip-pod-spawn, a08).
- It holds 44 px − / + buttons for temperature, ‹ › buttons for 15-minute moves, the period's end time ("–08:30"), Delete and Done.
- On narrow cards the time axis also zooms around the selection, so the neighbours separate.
- Focus moves into the panel; Done returns it to the bubble.

**Crowded spots.** At 24 h on a phone, setpoints 1.5 h apart overlap. A tap between two of them doesn't guess: the first tap zooms into that part of the day and the second tap chooses (e01 → e02 → e03, a09a).

**Add.** Tap empty chart space. A dashed "+" bubble and guide line appear at that time, at the temperature already in force there, with the same panel and an Add button (a09). Nothing is created until Add is pressed, so a stray tap is harmless.

**Delete.** The deleted setpoint's band slides down to the previous period's temperature while its bubble fades, so the step merges away instead of blinking out.

**Copy a day.** "Copy day…" turns the toolbar into day chips (f02). Copy produces copyDayOps (a delete and an add for each setpoint), and the target ribbons fade over to the new shape (f03).

**Bad data shows up as a problem to fix.** The sample has two setpoints at 12:00 on Saturday and Sunday. Their bubbles fan apart with red dashed rims. Tapping one explains the clash and offers "Keep 20.5° / Keep 19°", which is a single delete (b03). Other edits to that day fail validation in model.ts, and the card says why instead of breaking.

**Changes and preview.**
- Edited bubbles get a blue dot, and the day's original line stays as a dashed trace under the new one.
- A bar slides up from the bottom: "3 changes ⌄ · ↶ Undo · Preview". Expanding it lists the diff() lines and "Discard all", which needs a second tap.
- Preview calls the would-be-request service and shows its answer under "preview only, nothing is sent to the thermostat" (a11). The work ends there.

**Keyboard and screen reader.** Each day label is a button with aria-expanded, and each bubble is a focusable button labelled like "06:30, 21°, changed" (d02, d03).
- ↑/↓ change the temperature by 0.5° (Shift: 1°).
- ←/→ move the time by 15 min (Shift: 1 h).
- Delete removes the setpoint; Enter opens the panel, whose buttons all have text labels.
- A polite live region announces each result ("Moved to 18:15", "21.5°").

**Reduced motion.** Every spring lands on its target in the same frame and CSS transitions are off; in c01 all four frames are identical. The zoom still happens, instantly, because it changes what you can do rather than decorating it.

## How to build it in this setting
**Prototype files.**
- `src/card.ts` is the Lit 3 element `rising-ribbons-card`. It uses frontend/src/model.ts unchanged: every edit is a set_temp, move, add or delete op replayed through applyOps.
- `src/springs.ts` is a 99-line spring integrator.
- `build.mjs` bundles with esbuild, `serve.mjs` is a static server, and `shots.mjs` is the Playwright run.
- Run it with `node build.mjs && node serve.mjs`, then open http://localhost:8733/proto/.
- URL options: `?theme=dark|light`, `&override=1`, `&now=5:13` (weekday:hour), `&col=620px`, `&slow=5` (slow motion).

**Motion without Framer Motion.**
- Framer Motion needs React: about 45 KB gzip for React DOM plus 30 KB or more for Framer Motion, several times today's whole card.
- Motion One's animate() (about 3.8 KB) only plays CSS or WAAPI keyframes. It can't drive values the card computes every frame: band heights from a temperature spring, the zoom window, or keeping the bubble under the finger while zooming.
- What's actually useful in Framer Motion is a spring you can retarget mid-flight without losing its speed, and that takes about 0.6 KB.
- Every animated number is a key in one Springs map: row expand, panel height, each setpoint's time, temperature and opacity, the zoom window, and the temperature scale. One animation loop re-renders through Lit while anything moves and stops when everything settles.

**Weight** (esbuild minify, gzip -9, measured):

| part | gzip |
|---|---|
| Lit 3.3 | 5.9 KB |
| model.ts (unchanged) | 2.3 KB |
| springs | 0.6 KB |
| card logic + CSS | ≈ 10.2 KB |
| **total, dist/card.js** | **19.0 KB** (56.7 KB minified) |

Today's card is about 12 KB and presumably already includes Lit and the model, so this costs about +7 KB gzip. The CSS isn't minified (esbuild leaves css template literals alone); minifying it would save roughly 1 to 1.5 KB. No other runtime dependency was added.

**HA integration.**
- Width comes from a ResizeObserver on the card itself, never from the viewport, so every breakpoint follows the card's own width.
- Colours use only HA theme variables through color-mix(): --state-climate-heat-color, --card-background-color, --primary-text-color, --divider-color, --primary-color and --error-color.
- The chart uses touch-action: pan-y, so the dashboard still scrolls vertically over a day. Bubbles use touch-action: none with pointer capture, so dragging a bubble never scrolls the page.
- `previewer` is a function property. In HA it should call the integration's preview service with return_response and the ops; in the prototype it is a mock.
- The live context is an input (`live`): room temperature, target, override and ZonedNow. In HA it comes from the climate entity and zonedNow(new Date(), hass.config.time_zone).

## Verified with Playwright (Chromium 1228, shots/)
- **Phone, 390 px, light, touch:** real CDP touch events with slow 36-step and 40-step finger drags. Frame strips a02, a04, a06, a07; stills a09a, a09, a10, a11.
- **Phone, dark** (prefers-color-scheme), with an active override and the Saturday clash: b01–b03.
- **Reduced motion:** c01 (strip), c02.
- **Desktop, mouse and keyboard only:** d01–d04, with the live region checked.
- **320 px phone:** e01–e03.
- **1024 px dark wall tablet, touch, copy day:** f01–f04.
- No page errors in any run.

## Risks and what I could not verify
- **Real devices.** Nothing ran on an iOS or Android WebView or on a real kiosk. Still to check: the drag thresholds and step size on real fingers, HA's own scroll container in the companion apps, and whether iOS edge swipes cancel a drag partway. navigator.vibrate does nothing on iOS.
- **Screen readers.** ARIA was checked by inspection and the keyboard by Playwright, but VoiceOver and TalkBack were not tested. A bubble that takes all four arrow keys is a custom two-direction control; two role="slider" children per setpoint might be better, at the cost of an extra tab stop.
- **Frame cost.** The whole card re-renders on every frame while anything is animating. That is smooth in desktop Chromium but not profiled on an old kiosk tablet. The fallback is to re-render only the open day during a drag.
- **color-mix()** needs iOS 16.2+ or Chrome 111+. An older HA WebView would show no fills, so production needs a fallback computed in JS.
- **Op compaction.** Repeated nudges on one setpoint merge into one op, but an add followed by a delete of the same new setpoint leaves both ops in the list. They cancel out in diff(), but production should remove such pairs before preview.
- **Not built:**
  - auto-scroll when a drag reaches the edge of the zoomed window;
  - pinch-to-zoom;
  - editing RANGE setpoints;
  - a visible "from Sunday" label on the period carried over midnight.
- **The clash.** It isn't known which of two same-time setpoints the thermostat actually uses, so the card asks the person to keep one rather than guessing.
- **Placeholders.** The local replay fills touched_by and touched_tzo with placeholders; Python remains the source of truth for the real preview.