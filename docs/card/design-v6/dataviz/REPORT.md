# Round 6, information design: the ring as a chart of plan against room

## The lens, and what it showed me about the ring

I looked at the ring as a chart: what a person can read off it in one second, and how accurately.

- **One variable, by hue alone.** Hue is weak for magnitude: 19.5°, 21° and 22.4° all read "orange". Warm vs set-back shows; which warm period is warmest doesn't. Colour-blind readers get less.
- **No orientation.** With no ticks, the 24-hour dial reads as a clock face: at 10:40 the dot sits where a clock says 5.
- **The centre number has no place on the chart.** "20.4° inside" is the only measured value, but nothing relates it to the plan.
- **Past and future look the same**, though only the rest of the day can still change.
- **Short periods turn into dots.** Round caps on thin arcs made the evening's 45-minute periods look like beads, not durations.

## Directions considered

1. **Temperature as radius (a radial step chart).** Warmer periods reach further out, so the day reads as a skyline. Length and position are the channels people read most accurately; hue stays on as a second cue.
2. **Plan against room.** Draw today's room temperature from Home Assistant's recorder as a line on the same radial scale. On plan, the line hugs the band's edge; when the room lags, it dips into the band.
3. **Warm-up report.** For each step up in the plan, when the room actually got there, said in words (readout and screen reader).
4. **Heating duty arc** where `hvac_action` was "heating". Rejected for the glance (collides with the centre number at 92 px); kept as one spoken sentence.
5. **Week as seven concentric rings.** Rejected: about 3 px per ring; the bars below show the week better.
6. **12-hour face, or "now" fixed at the top.** Rejected: needs a.m./p.m., and breaks the link with the bars below.
7. **Countdown arc to the next change.** Rejected: the header already says "until 17:45 · then 22°".
8. **Labels on the ring.** Rejected: under 7 px. The scrub readout labels what the finger points at.
9. **Forecast of when the room reaches the next target.** That would need a warm-up model plus outdoor temperature (new data). Proposed in 3 below, not built.

## Proposals, ranked

### 1. Plan against room (built)

What it shows, at a glance:
- **Skyline:** band thickness encodes the planned temperature, on a scale fitted to today's range and never narrower than 4 °C, so a half-degree wobble doesn't look like a cliff. Hue stays as a second cue. Periods are separated by square-ended gaps, not round caps, so a short period reads as a short period.
- **Ticks** at 00, 06, 12 and 18 (midnight's longer), just outside the band.
- **The past is veiled** (background colour at 50 % over midnight→now). The rest of the day reads strongest.
- **Room line:** today's room temperature from the recorder, on the same radial scale, from midnight to now.
- **The dot is the room:** its distance from the centre is a temperature. At "now" it sits at the room's reading, so "20.4° inside" has a place on the ring: just outside the 19.5° edge, meaning above plan.

| Gesture | Week view | Day open (editing) | Read-only user |
|---|---|---|---|
| Glance | skyline, room line, room dot | same | same |
| Tap | open today (unchanged) | go to now / select the setpoint in effect now (unchanged) | hint about holding |
| Hold + slide round | the dot follows the finger, riding the room line in the past and the plan's edge in the future. Readout: **"at 07:00 · room 20.5°"**, big **22.5°** (the plan), **"05:45–07:45 · missed"** (or "on time", "late +55 min", "warming…"). Each period crossed gives a haptic tick. | same | same |
| Release | the dot springs home to now, at the room's radius | same | same |
| Keyboard | ←/→ 15 min, Shift 1 h, Home/End, Esc back; each step is announced as "06:45, planned 22.5°. Room was 20.2°, 2.3° below plan. 22.5° was never reached" | same | same |
| Screen reader | the ring's description adds: "Room now 20.4°, 0.9° above plan. Warm-ups so far: 1 of 2 reached; 22.5° from 05:45 was never reached. Heating ran 4 h 36 min so far." | same | same |

Data: the room line uses `history/history_during_period` for the configured `climate_entity` (one read on load, then at most every 10 minutes, from the lazy ring chunk). This is **existing data in Home Assistant's recorder, not a new source**, and nothing is written. With no climate entity, no recorder or an error, the line is simply absent; the skyline, ticks, veil and dot all still work (tested).

### 2. Skyline only (no history)

The same chart without the room line: what any install without a recorder gets automatically. It is worth having on its own, since it fixes the hue-only and orientation problems.

### 3. Warm-up coach (needs new data, not built)

With several days of history (the recorder keeps 10 by default), the card could suggest: "your 06:30 warm-up usually lands at 07:20; start at 05:40?", and a tap would make that a **preview** (`nle_schedule.preview_set_schedule`) of one time move. Accuracy would also need outdoor temperature, a new data source. I didn't build it: I couldn't validate the model on simulated data.

## Why this pick

Every gesture behaves as before, and the 31 existing checks pass unchanged. What changes is what the ring *says*. It stops repeating the schedule (the bars already show it) and answers "is the heating doing what I asked?". A late or missed warm-up is evidence for moving a setpoint earlier, in the day editor right below.

## What I measured

All numbers come from `measure.mjs` (raw output in `measurements.json`). The test was a slow backwards lap through the past, then a fast half-lap, on the 360 px card.

| | Chromium, 4× CPU throttle, CDP touch | WebKit (Playwright), mouse, no throttle |
|---|---|---|
| frame interval, mean / p95 / max | 16 / 17 / 24 ms | 16 / 20 / 24 ms |
| frames over 20 ms | 1 of 626 | 6 of 211 |
| card frame cost, mean / p95 | 0.09 / 1 ms | 0.41 / 1 ms (timer resolution is 1 ms) |
| finger→dot along the ring, mean / p95 / max | 0 / 0 / 0.96 px | 0.05 / 0.59 / 1.4 px |

- `npx pnpm run check`: typecheck, **12/12 unit tests** (4 new ones for the chart maths and the history parser) and **33/33 e2e checks** (2 new ones: chart present plus keyboard readout with the room; no history, no line, no errors).
- **Sizes (gzip):** the eager card is unchanged at 15.3 + 2.5 + 2.2 KB, and its budget is untouched. The lazy ring chunk grew from 4.0 to 6.6 KB, putting lazy at 29.5 of 35 KB. I'm not asking for a bigger budget.
- **Prototype:** `index.html`, a single file of 139 KB (card, sample schedule and mock inlined). It made no network requests in Chromium or WebKit. Links on the page show other times of day (`?at=19:30`), the line switched off, and dark theme.

## Risks, and what I could not verify

- **The room line in the prototype and tests is simulated** (`frontend/e2e/sim.ts`: a simple house model following the sample schedule). I have not seen real recorder data. Thermostats that report only on 0.5 °C changes, or rarely, will give a coarse, steppy line. The parser handles both the compressed and full HA history formats, but only against hand-made samples.
- **History cost:** one websocket read per load, then one every 10 minutes (about 100–300 rows a day). `history/stream` would be cleaner, but it's more code.
- **"Midnight"** for the history window is now minus seconds since midnight, so on a DST-change day the first hour can be off.
- **The radial axis has no labels.** Outward = warmer is taught by the colour, the legend and the readout. Cool periods are thin, so an on-plan room line at night sits near the inner edge and can look decorative (`shots/proto-1930-dark.png`). I couldn't test with people.
- **The warm-up rule** ("within 0.3 °C", "a step up of at least 0.5 °C", "on time within 5 min") is my choice, not validated.
- **Not verified:** iOS Safari under a real finger (WebKit here is Playwright's desktop build, mouse, unthrottled; its 6 slow frames have no baseline); kiosk tablets; the longer readout at 280 px, where it may wrap.

## Files

Card: `frontend/src/ringdata.ts` (new), `ring.ts`, `card.ts` (declarations). Tests: `test/ringdata.test.ts`, `e2e/run.mjs`, `e2e/sim.ts`. Here: `index.html`, `src/proto.ts` + `build.mjs`, `measure.mjs` + `measurements.json`, `shots/`.
