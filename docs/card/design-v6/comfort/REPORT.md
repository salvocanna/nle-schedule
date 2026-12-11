# The daily ring through a comfort lens

**Lens:** home heating and comfort. That means how a heating system, a house and the people in it behave over a day, and what they care about.

## What it made me notice

The ring shows **what was asked for**. People feel **what the room is**. A setpoint means "start heating at 17:00", not "warm at 17:00". Radiators take one or two hours to lift a room by 3–4 °C. "I set it for 06:30 and it was still cold at 07:30" is the classic schedule complaint, and the ring can't show it: its centre is one moment, and its segments are targets with hard edges.

Comfort questions, in order:

1. Is it warm? (answered today: "20.4° inside")
2. **When will it be warm?**
3. **Why was it cold this morning?**
4. How do I make it warm on time without wasting heat?

The card can answer 2–4 with data it already has. The climate entity's `current_temperature`, `temperature` and `hvac_action` are in HA's recorder, and a few days of them show how fast *this* room warms and cools.

## Directions considered

| | Direction | Verdict |
|---|---|---|
| A | **Room thread + "warm by"**: an inner ring that is the room, measured then forecast; a one-tap fix for late warm-ups | **Top pick, built** |
| B | Comfort gaps: shade the parts of the day spent below target | Folded into A (colour, scrub text, screen-reader text) |
| C | "I'm cold" boost: turn the centre for +1° for an hour | Rank 3. Writes to the device (`climate.set_temperature`), so only a mock here |
| D | Coast-down: "heating stops 22:30 but it's warm until 23:40: stop at 22:00?" | Rank 2. Same model, aimed at energy |
| E | Outdoor-aware forecast | Later: needs a weather entity and a second history fetch |
| F | Boiler duty arcs (`hvac_action`) | People care about warmth, not boiler minutes; used only to learn rates |
| G | Seven concentric rings for the week of comfort | Too dense at 92 px; repeats the bars |

### Gesture maps

**1. Room thread + "warm by" (built).** Everything that existed is kept.

| Gesture | Week or day view | Read-only |
|---|---|---|
| Glance | The thread inside the ring is the room: solid = measured, faint = forecast. The header adds "warm ≈18:55" after a late step up, or "21.5° by ≈18:05" during a warm-up | same |
| Tap ring | unchanged (go to now) | hint |
| Hold + slide | existing scrub, plus a line: "room ≈ 19.5° · warm ≈ 18:55" ahead, "room was 18.9°" behind | same |
| Tap **Warm by 17:45 · start 16:30** | One `move` edit: Undo works, and Preview calls `preview_set_schedule`. The forecast re-runs and the header reads "warm ≈17:40" | hidden |
| Keyboard | Arrow keys scrub; each step announces the room too. The button is in the tab order after the ring | |
| Screen reader | Ring description: "Room: 22.0° from 17:45: the room should reach it about 18:55". The hero label adds the arrival time. The button's label gives the lag, the new start time and "nothing is sent" | |

**2. Coast-down.** The same map. Scrubbing over a cool-down reads "still warm until 23:40", and a "Stop earlier" chip makes the matching `move`. About 40 lines; no new data.

**3. Boost.** Hold the centre and turn it: +0.5° per 30°, with the duration set by how far you slide. The result is a mock sheet: "Would call climate.set_temperature 22° until 19:00 — not sent". Whether a card should ever do this is a product question.

## Why A, and what I rejected

- It answers questions 2 and 3 from existing data, and changes nothing people already know.
- The insight becomes one safe action: a single `move` (one of the four allowed operations), reversible, and ending in the existing preview ("Tue 17:45 → 16:30").
- It corrects itself. Rates are medians over this room's own warm-ups and cool-downs. If the thermostat already does optimum start, the room is warm on time and nothing is offered. With too little history the forecast is marked "Estimated" and **no fix is offered**: the card never proposes a change based on a guess.
- It is all in the lazy ring chunk.

Rejected within A:
- Encoding temperature as the line's radius. Too busy at 92 px; colour matches the bars.
- Putting the fix on scrub release. Release already means "spring home".
- Putting it in the footer. That's far from the insight.

**Model** (`src/comfort.ts`, pure, unit-tested):
- The room warms at `heat` °C/h below target and cools at `cool` °C/h above it, then holds. Defaults: 1.5 and 0.5 °C/h.
- A warm-up is "late" if, for a step up of at least 0.5°, the room is still more than 0.3° short 15 min after the asked time.
- The fix starts earlier by the lag, rounded up to 15 min, but never before one slot after the previous setpoint.

## Measurements

From `measure/bench.mjs`, with raw results in `measure/results-*.json`. 360 px; the baseline is the previous commit.

| | Baseline | Comfort |
|---|---|---|
| Chromium, real touch, **4× CPU throttle**, two laps of scrub: p50 / p95 / max | 16 / 17 / 25 ms | 16 / 17 / 28 ms |
| …frames > 20 ms / long animation frames | 1 / 0 | 1 / 0 |
| WebKit, mouse scrub: p50 / p95 / max (> 20 ms) | 16 / 20 / 22 (11) | 16 / 19 / 20 (0) |
| "Warm by" tap and header change, 4× | — | p95 18, max 23 ms, 0 long frames |
| Comfort model per header refresh, 4× | — | 0.35–0.45 ms |
| Eager card, gzip (budget 20,480 B) | 20,348 B | 20,347 B |
| Ring chunk (lazy), gzip | 4,108 B | 7,319 B (lazy total ≈ 27.9 of 35 KB) |

The scrub adds no per-frame work. The thread is one element: a 97-stop `conic-gradient` behind a radial mask. It is rebuilt only when the header refreshes, and while pressed it only gets the ring's `scale()`.

**Tests:** `pnpm run check` passes, with 13 unit tests and 35 e2e, all earlier ring tests included. New:
- model: rates recovered from synthetic history within ±0.35 °C/h; after the fix the forecast is warm on time; the fix never crosses the previous setpoint;
- comfort e2e: the thread is there; the header says "warm ≈"; the scrub says "room ≈ … · warm ≈ …" ahead and "room was …" behind; the button hides while scrubbing;
- warm-by e2e: the target is at least 44 px, hit-tested 2 px inside its top edge; one tap gives exactly one `move` op; the preview reports nothing sent; Undo restores the offer;
- no recorder: no errors, "Estimated", no fix;
- read-only user: comfort shown, no fix.

**Prototype:** `index.html` plus `app/`, 51 KB gzip in total. It runs the real card source with a mock HA, the v4 sample schedule and a synthetic week of history. Time buttons (`?at=05:30`, `17:20`, …) let you try any warm-up at any hour. I checked it in Chromium and WebKit at 390 px, light and dark, at four times of day: no errors and no outside requests.

## Risks and what I could not verify

- **History cost.** Climate rows carry every attribute, so a first fetch could be several hundred KB. I limited it to 4 days with incremental refetches every 15 min, but couldn't measure against a real recorder. If it's too heavy: use a temperature sensor with `minimal_response`, or a server-side "rates" service (a new endpoint, about 50 lines of Python).
- **Accuracy.** A linear model ignores outdoor temperature, sun and open doors, so it can be tens of minutes off. That's why it says "≈" and never applies anything by itself. I tested it only on synthetic data.
- **Weekly scope.** The fix moves this weekday's setpoint for every week. For a warm-up that has already happened, it helps from next week: the announcement says so, the pill doesn't.
- **Layout.** When a fix is on offer, the header grows by about 33 px, once, animated over 300 ms (instant under reduced motion; just appears on iOS before 16).
- **Legibility.** The thread is about 2.2 px wide and neighbouring temperatures differ only in hue. It still needs a colour-blind check.
- **Not verified:** a real finger on a phone, the iOS companion WebView, kiosk tablets, and DST days.

Everything is read-only except the fix, and the fix only makes an unsaved edit and its preview, so the thermostat runs exactly as before if HA is down.
