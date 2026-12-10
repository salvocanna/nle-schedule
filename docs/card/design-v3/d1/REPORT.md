<!-- Written by design agent d1 and returned as text because subagents could not write report files. Saved verbatim by the orchestrator, unedited, from the agent's own message. -->

# d1 — Ribbons & Ladder

A weekly heating schedule card where the week is seven temperature ribbons. Tap a day and its ribbon unfolds into a vertical ladder, one rung per period. Each rung has two handles of its own, a time and a temperature, and both move in detents.

Prototype: `proto/index.html` (serve `proto/` statically; `?w=300|760|1000` sets the card width, `?override=1`, `?day=0-6&t=seconds` set the live context). Source: `proto/src/card.ts`, `proto/src/motion.ts`. Build: `node proto/build.mjs`. Playwright run: `node tools/drive.mjs`, which writes `shots/` and `shots/drive-log.txt`.

## 1. The idea, as the person would experience it

**At a glance.** The card opens on the week: seven ribbons, Monday to Sunday, with 00/06/12/18/24 marked above. Each ribbon is coloured by temperature: blue for setback, near-neutral sand around 18–19°, amber to red for comfort. You can read the shape of the week at a glance: the morning blip, the long midday, the warm evening. On today's ribbon a needle marks *now*. The header gives the room temperature (20.4°) and what the heating is doing ("heating to 21° until 08:30"). If someone has overridden the schedule, it says so instead: "Manual 23° · schedule says 19°" (`shots/01`, `shots/10`).

**It grows when you need it.** Tap *Tue* and the ribbon's coloured segments fly out of the strip and land as bars, one under the other, like a hand of cards being dealt. Each bar's length is its temperature, and each rung's height grows with the period's length. The other days stay where they are as ribbons, so you never lose the week. Tap the header again and the bars fly back into the strip (`shots/seq-open-monday-*.png`, 8 frames from 0 to 600 ms).

**Changing a temperature.** Put a finger on the "21.5°" bubble at the end of a bar and slide sideways. The bubble swells, and a dark callout appears *above* your finger (so the finger does not hide it) with the value in big type and "from 17:00" under it. The value moves in 0.5° detents, **never faster than one step per 14 px** of finger travel, however narrow the card. On Android each detent gives a 4 ms haptic tick. Below 6 px of travel nothing happens, so a resting or shaky thumb changes nothing. A dotted line in the bar keeps the original value visible until you send (`shots/03`).

**Changing a time.** The time ("08:30") is its own handle on the left of the rung. Drag it up or down: 15 minutes per 12 px, clamped between the neighbouring setpoints. As you drag, the rungs above and below stretch and shrink. Time and temperature are separate targets, not two axes of one bubble, so a slightly diagonal drag cannot change the wrong one. That separation is the main answer to "not oversensitive" (`shots/05`).

**Tap instead of drag** and a small panel (the *lens*) springs open under that rung. It has − / + for temperature and for start time, **Split** (adds a setpoint in the middle of the period at the same temperature, ready to adjust), **Delete**, **Undo** and **Done**. If the stored value is a raw float, the lens says so quietly ("stored 18.98"). On cards wider than 620 px the lens opens beside its rung rather than under it (`shots/04`, `shots/21-*`).

**Nothing is sent.** Every edit adds to a sticky tray at the bottom: "3 changes not sent · Review". Opening it lists the changes in words ("Mon 08:30 → 09:15", "Mon 17:00, 21.5° → 23.5°", "Mon 14:30 19°, new"). **Preview request** calls the preview service and shows what would be sent, under "Nothing has been sent to the thermostat" (`shots/08`). **Discard all** puts everything back.

**When the data is wrong, it says so.** In the sample, Saturday and Sunday each have two setpoints at 12:00 (20.5° and 19°). Those days carry a "!" in the week view. Opened, the day shows: "2 setpoints share 12:00. The thermostat can only follow one. Which should stay? [Keep 20.5°] [Keep 19°]". One tap turns that into a single `delete` op (`shots/11`, `shots/12`). The model's `validateDay` would reject *any* edit on those days until this is resolved, so the card asks first instead of failing at preview.

## 2. Directions explored

1. **Ribbons & Ladder (chosen).** Week as ribbons, day as a vertical ladder with separate time and temperature handles.
2. **Step curve with bubbles and a zoom lens.** The classic chart: 24 h across, temperature up, a draggable bubble on each step, and a tap-to-zoom 6 h window for precision. This is the closest to the vendor's page. Rejected because at a card width of 320–360 px, 24 h is about 12 px an hour. The sample has setpoints 90 minutes apart (about 19 px), so 44 px targets overlap. Only a zoom *mode* fixes that, and modes are what makes the vendor's page uncomfortable on a phone. A diagonal drag on one bubble also has to be split into time and temperature by guessing the axis.
3. **Seven 24-hour dials.** Each day is a ring, setpoints are beads, and you drag around the ring for time and in or out for temperature. Pretty, and the "spawn and grow" transition is natural. Rejected: angular drag is imprecise near the centre, seven dials at 360 px are unreadable, and labels on arcs fight the 0.5° readout.
4. **Continuous week tape centred on now.** A horizontally scrolling 168 h strip, like a tide chart, with semantic zoom (pinch from week to hour). Rejected: it hides the week's *shape* behind scrolling, and horizontal scroll against horizontal drag is a known conflict inside the iOS and Android WebViews and HA's swipe navigation.
5. **Day templates** ("Workday", "Weekend", painted onto days). This matches how people think, but the data has no templates, so it is a UI over `copyDayOps`. I kept it out of the prototype. It fits later as a "Copy this day to…" action in the open day's header. That is a series of delete and add ops, which the brief allows.

Why the ladder: it is the only direction where every handle is 44 px *by construction*, whatever the period length and card width, because rungs have a minimum height and the two handles never share an axis. It also reads top to bottom like a day, which suits a phone. Nothing in it needs a mode. The week view stays a true-scale timeline, so it still looks like a schedule.

## 3. Motion inventory

| Moment | What moves | How |
|---|---|---|
| Open or close a day | Section height grows (layout); each ribbon segment FLIPs into its bar, staggered 22 ms; time pills and bubbles pop in, staggered 28 ms; chevron turns | WAAPI with a spring baked into a CSS `linear()` easing |
| Drag temperature | Bubble scales 1.18; callout pops; bar width follows each detent (220 ms spring); colour shifts | CSS transitions |
| Drag time | Rung heights reflow (320 ms spring); time pill tints | CSS transitions |
| Tap → lens | Lens grows from 0 height; its controls rise in, staggered 24 ms | WAAPI |
| Delete | Rung collapses to 0 and fades, then the previous period visibly takes over | WAAPI |
| Change count | Badge bumps | CSS keyframes |

The springs are simulated once at load (`motion.ts`, about 40 samples) and handed to the compositor as `linear(...)`, so no JavaScript runs per frame during an animation. Where `linear()` is unsupported, a `cubic-bezier` fallback is used. **Reduced motion:** every WAAPI call returns early, and a media query turns off CSS transitions and keyframes. In the Playwright run with `reducedMotion: "reduce"`, opening a day created **0 animations** (`drive-log.txt`, `shots/13`).

## 4. Accessibility

- Day headers are buttons with `aria-expanded` and a full spoken summary ("Monday, 5 setpoints, 17° to 21.5°, edited").
- Bubbles and time pills are `role="slider"` with `aria-valuetext` ("21.5°C", "from 06:30"). The keys:
  - Bubbles: arrow keys move 0.5°, PageUp/PageDown move 1°.
  - Time pills: arrow keys move 15 min, PageUp/PageDown move 1 h.
  - Delete/Backspace removes a setpoint; Enter opens the lens; Escape closes it.
- A polite live region announces each value ("Tuesday, from 07:30, 22°").
- Verified in the run: two ArrowRights and one PageDown gave "22°C" and "from 07:30".
- Touch-target audit in the run: **0 buttons under 44×44 px**.
- Focus rings use `--primary-color`.

## 5. How to build it in this setting

- **Lit 3 + TypeScript**, as today. There is no animation library: `motion.ts` is **0.96 KB gzip** on its own (spring → `linear()`, FLIP, height growth, staggered entry).
- **Measured** with esbuild `--minify` and gzip -9:
  - The whole prototype card with Lit is **16.1 KB gzip**.
  - Without Lit it is **10.6 KB**, which includes the parts of `model.ts` it uses (the whole model is 2.3 KB) and about 3.5 KB of CSS.
  - Against today's ~12 KB, that is about **+4 KB**.
- **Libraries considered and not used:**
  - Framer Motion needs React (React + ReactDOM is about 45 KB gzip before Framer itself), so it is out of the question inside a Lit card.
  - Motion's vanilla `animate` would cost roughly 2.5 KB (mini, WAAPI-only) to about 18 KB (full, with its own spring engine and layout animations). These are published figures; I did not measure them here.
  - Hand-rolled is smaller, and FLIP plus `linear()` springs cover everything this card does. If the team prefers a maintained dependency, `motion/mini` is the one to take.
- **Layout:**
  - `container-type: inline-size` on the host.
  - Below 380 px the lens goes full width.
  - Above 620 px the lens docks beside its rung.
  - No media queries on the viewport, because the card's width is unrelated to the screen's.
- **Theme:**
  - Only HA variables are used (`--primary-text-color`, `--secondary-text-color`, `--card-background-color`/`--ha-card-background`, `--divider-color`, `--primary-color`, `--warning-color`, `--error-color`, `--ha-card-border-radius`).
  - The temperature ramp is `oklch` with fixed lightness, readable on both themes.
  - Bubble text is drawn in theme colours on the card background, never on the ramp, so contrast does not depend on the temperature.
- **Ops:** the card keeps a per-setpoint working copy (original and current time and temperature, new, deleted) and turns it into ops at the end, in a safe order:
  1. deletes;
  2. later-moving moves, latest first;
  3. earlier-moving moves, earliest first;
  4. set_temps;
  5. adds.

  Edits to a *new* setpoint rewrite its `add` rather than emitting ops against a key the device has not assigned. Dragging back to the original displayed value restores the raw float, so no op is sent. Every edit is validated with the shared `model.applyOps` before preview is enabled. The ops from the phone session are in `shots/ops-after-phone-session.json`.

## 6. Findings from the data and the model

- **Duplicate times** in the sample (Sat and Sun at 12:00) make `validateDay` reject every op on those days. The UI must surface this before editing, and the prototype does.
- **`model.diff` mislabels delete + add.** `nextKey` reuses the highest key after a delete. Delete Monday's key 4 (22:30) and add a setpoint, and the new one also gets key 4, so `diff` reports "Mon 22:30 → 14:30 17° → 19°" as one *change*. The prototype writes its change list from its own items instead. The integration should check whether the device or the Python side assigns keys the same way.
- **Raw floats** (21.03, 18.98) display as 21° and 19°. The card never rewrites them unless the person changes the displayed value.

## 7. Risks and what I could not verify

- **Real devices.** Everything was run in Playwright's Chromium (touch emulation, phone at 390×844, a 300 px column, tablet and desktop widths, light and dark, reduced motion). I did not run it in the iOS or Android companion apps or on a kiosk.
  - `linear()` easing needs Safari/iOS 17.2+; older versions fall back to cubic-bezier.
  - `navigator.vibrate` does nothing on iOS.
- **Inside HA.** The card was not mounted in HA. Three things to check there:
  - `scrollIntoView`, and the sticky tray inside HA's own scroll container and shadow roots. The tray can cover the last rung until you scroll; the Playwright script had to centre targets for that reason.
  - Interplay with HA's edit-mode long-press and the sections-view grid when the card grows tall.
- **Height animation is layout work.** It is smooth here, but needs checking on a low-end wall tablet. The fallback would be to animate `grid-template-rows` or clip-path only.
- **Screen readers.** ARIA roles and values were checked programmatically, not with VoiceOver or TalkBack.
- **Preview service.** Its response shape is mocked in `index.html` and clearly labelled as a mock. The card only renders whatever comes back.
- **Duplicates on the device.** Which of two same-time setpoints the thermostat actually follows is unknown. The prototype assumes the later key wins (stable sort) when drawing, and asks the person to choose.
- **Gain constants.** 14 px per 0.5° and 12 px per 15 min feel right in emulation; they need a thumb test on a real phone.
- **The reference archive** is a React bundle. I looked only far enough to confirm that, and took nothing from it.