# Heating schedule card: design v4, combined prototype

Prototype: `index.html` (one self-contained file, no network requests). Serve the folder (`python3 -m http.server 8731 --bind 127.0.0.1`) and open `http://127.0.0.1:8731/index.html`. Add `?now=1:07:10` for a fixed "now" (Tuesday 07:10), `?theme=dark`, `?w=300`. The "Toggle manual override" button in the demo controls shows the manual-override state.

## What came from where

| Part | From | Notes |
|---|---|---|
| Heading: 24-hour ring of today's schedule, room temperature inside, "now" dot | s2 | Rebuilt on s1's colour ramp and data; arcs are rounded pills with the same gaps as the day bars |
| Status: flame (Heating) / moon (Holding) / hand (Manual override), large target in its colour, "until 08:30 · then 18.5°" | s2 | Flame flicker as in s2; the icon pops when the mode changes |
| Soft glow behind the heading | s1 + s2 | s1's wash in the target colour, centred on the ring as in s2; s1's breathing glow moves from the old orb to the ring while heating |
| Week bars, day chart, morph from bar to chart, editing (hold, drag, zoom, steppers, add/delete, swipe days), bottom bar, before/after preview | s1 | Unchanged |
| Spring engine, haptics, ops builder, measurement scripts | s1 | Unchanged |

## Making it one design

- **One colour ramp.** The ring, the big target, the glow, the day bars, the chart line, fills and bubbles all call the same `tempColor` (s1's ramp: 14° blue → 19° amber → 23.5° red). s2's slightly different ramp is gone.
- **One shape.** The ring's arcs are the day bars bent into a circle: one arc per period, rounded ends, a small gap between periods, in the same order and colours as today's bar. The ring's now dot matches the "now" pin on today's bar (dark dot, background-coloured halo).
- **One motion language.** On first render the ring sweeps in clockwise with the same small overshoot as the points popping onto an opened chart. When you commit an edit to today, the ring's arcs glide to their new lengths and colours (0.45 s, slight overshoot) while today's bar updates, so the heading visibly follows your edit. The target number fades between colours. Reduced motion turns off the sweep, the arc glide, the flicker and the breathing glow.
- **The ring always shows today**, live from the edited (not yet sent) schedule, so the heading answers "what is it doing now and what's next" and stays put while you browse other days.

## Measurements (final build)

Same scripts as s1 (`measure/feel.mjs`, `measure/ops-fuzz.ts`), 390×844 @3x, page at `?now=1:07:10`, so "today" is the Tuesday the tests edit and every committed edit also animates the ring.

| Item | Chromium, 4× CPU throttle (3 runs + reduced motion) | WebKit (3 runs + reduced motion) |
|---|---|---|
| Worst frame, all scenarios | **16.8 ms**, 0 frames over 20 ms in every run | 19–20 ms in idle and code-driven motion; **20–25 ms** worst per run under synthetic touch (0–3 single frames over 20 ms per run; reduced motion 28 ms once, on the first open) |
| Card's own work per frame | p95 ≤ 4 ms, max 6 ms | p95 ≤ 4 ms, max 5 ms |
| Finger lag, slow temperature / time slide | 0 px / 2.23 px max | 0.88 px / 1.35 px max |
| Steps | 7 × 0.5 °C, 6 × 15 min, 4 after hold-then-slide, as expected | same |
| Tap with 2 px jitter; trembling finger | selects, no change; no change | same |
| Vertical swipe from a point / from the chart | page scrolls 199 px / 192–199 px, no change | no change (synthetic events can't scroll) |
| Hold, then slide | page scrolls 0 px, temperature changes | same |
| Interrupts: close → other day; zoom → other point; open → back; sheet | 7.3 px/frame; 3.3 px/frame; reverses from current speed; 0.10/frame | 7.0; 2.9; same; 0.09 |
| Keyboard only; ops valid; ops fuzz | pass; pass; 3000 / 3000 | pass; pass |

**WebKit's worst frame.** s1 had 3 frames of 24–29 ms in one WebKit run (opening a day, and both slow slides). In the combined build:

- **First open after load** (s1: 26 ms) was a one-time cost: WebKit painting the chart's gradients for the first time. Later opens are 17–19 ms. The card now paints the chart once, invisibly (opacity 0.004, for 3 frames), at idle time after loading. That brings the first open to 19 ms in most runs; one run in four still had a 22 ms first frame.
- **Slides:** 0–3 isolated frames of 21–25 ms per run remain. The card's script stays ≤ 5 ms in those frames. Disabling the heading's flicker and breathing changed nothing. With no injected input, 720 WebKit frames of week view, day view and code-driven selection zooms never went over 19 ms.
- So the remaining spikes most likely come from Playwright dispatching a synthetic pointer event every frame, not from the card. That is not proven, and iOS Safari on a phone is still unmeasured.

Not reached: "WebKit worst frame under 20 ms" holds for animation with no input, but not in every run under synthetic touch. Raw data: `results/*.json`, `results/SUMMARY.md`.

## Size

| File | Size | gzip (level 9) |
|---|---|---|
| `dist/card.js` (the card alone) | 62.2 KB | **20.5 KB** (20,985 B) |
| `index.html` (demo page, card and sample data inlined) | 68.7 KB | **22.2 KB** (22,753 B) |

The ring heading adds about 1 KB gzip over s1's card (19.9 KB → 20.5 KB): it replaces s1's orb header and its styles, and adds the moon and hand icons. No libraries.

## Files

- `index.html`: the prototype
- `dist/card.js`: the card alone
- `src/`: `card.ts` (header replaced), `styles.ts` (header styles replaced), `spring.ts`, `work.ts`, `haptics.ts`, `main.ts`, `index.html`
- `build.mjs`, `measure/` (`feel.mjs`, `shots.mjs`, `summarize.mjs`, `ops-fuzz.ts`, `run-ops-fuzz.mjs`)
- `results/`: per-run JSON, `SUMMARY.md`, `ops-fuzz.txt`, `shots/` (22 screenshots: 300 light, 390 dark, 844 landscape, 900 dark desktop in week, day, selected, edited and preview states, plus `390-light-override` and `390-light-holding`)
