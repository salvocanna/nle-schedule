# The daily ring, for everyday household use

## The lens, and what it showed me

Most of the time the card isn't being *edited*. It's being glanced at by whoever is passing: someone on a phone in bed, someone at a wall tablet in the hall with their coat on, a teenager, a guest. Only one person in the house plans the week, and only admins can edit it. For everyone else, the version in this branch gives the ring's tap to the planner ("go to now" in the editor). Non-admins get a hint about holding instead.

| Moment | Who | What they want right then |
|---|---|---|
| Waking, phone in bed | anyone | "Is it warm yet? When does it come on?" |
| Leaving | whoever leaves last | "Turn it down, nobody's home till 6." |
| Arriving cold | anyone | "Warmer, now." |
| Evening on the sofa | anyone | "A bit warmer, just tonight." |
| Bedtime | anyone | "When does it drop? Is the override still on?" |

Almost every moment is about **right now, until the next change**. Almost none is about the week. The header already answers "what now, until when" in text ("19.5°, until 17:45 · then 22°"). What's missing is the household's most common *action*, the one every physical thermostat has: **warmer or cooler for a while**. Any HA user, not only admins, may do that, because it's a `climate.set_temperature` and not a schedule edit.

So my reading is that the ring is the house's thermostat dial. Tapping it should give "right now" to whoever is there. The planner's tools are one more tap away.

## Directions considered

1. **"For now" panel from a tap** (built). Tap the ring and a small panel opens: − 19.5° +, "until 17:45", Set. An outer band on the ring shows the stretch from now to the next change that a "for now" would cover. Set ends in a labelled mock.
2. **The ring as a rotary knob.** Turn round the ring to set a temperature for now, like a classic dial. Rejected: it collides with hold-and-slide (time scrub). Half-degree steps by angle on an 80–92 px ring are fiddly for a cold hand.
3. **"Warm by …" estimate.** The centre would say when the room reaches the target, from the heating rate. It needs a new data source: recorder history of `current_temperature` plus `hvac_action`, about one `history/history_during_period` WS call per card load, and a model that stays honest on cold days. Not checkable with sample data. Ranked 3rd.
4. **"Away until …" from the ring** (turn down until a chosen time; drag the band's end round the ring). It would write to the device (a set_temperature now plus an automation or a timed restore). This is direction 1 plus a time end, and I'd add it second. Hold-and-slide is already taken by time scrub, so the end would be set with steppers in the panel, not by dragging.
5. **Leave the tap as "go to now".** Rejected for this lens: it serves the one person who already knows the card. Kept as "Today's plan" inside the panel.

### Ranked, with gesture maps

**1. Right now (built)**

| Gesture | Card state | What happens |
|---|---|---|
| Tap ring | any (week or day open), any user | Panel opens under the header, over the week (no re-layout); light haptic |
| Tap ring / ×  / tap elsewhere / Esc | panel open | Panel closes; focus returns to the ring if it was inside |
| − / + | panel | 0.5 °C steps (9–32, bump at limits); outer band on the ring shows now → next change, in that temperature's colour |
| Set | panel | **Mock**: "Nothing was sent. A real card would ask the thermostat for 20.5° until 17:45 (climate.set_temperature)". Band stays on the ring, title says "For now (mock)" |
| Back to schedule | after a mock, or under a live manual override | **Mock**: would end the override |
| Today's plan | admins | The old tap: week → today's chart → setpoint now → deselect |
| Hold + slide | any | Unchanged: scrub through today (closes the panel) |
| Enter / Space | ring focused | Opens panel, focus on +; Tab → Set → Back → Today's plan; Esc closes |
| ← → Home End | ring focused | Unchanged: look through today |

Screen reader: the ring's label says "Press for right now: warmer or cooler for a while". Once a mock is set it also says "For now 20.5° until 17:45 (mock, not sent)". The panel is a named group with `aria-expanded`/`aria-controls`, and results are announced.

**2. Away until…**: same panel, plus a "until" stepper (15-min steps) and an "Away" preset. Needs device writes and a restore at the chosen time. HA can do that with a script or automation; the thermostat still works without HA, but the restore wouldn't happen if HA is down. The panel would have to say so.

**3. Warm by…**: centre text "warm by 07:20" while heating. Needs recorder history (above), roughly 1–3 KB lazy plus one WS call.

## Why the top pick

- It serves the most people, most often, and it's the only one that is useful to non-admins.
- It needs no new data. Everything comes from live context: target, override state, the stored schedule (the *stored* week, `baseWeek`, not pending edits) and the time zone.
- It keeps every existing gesture. Scrub is untouched; "go to now" is one tap deeper.
- It is honest about the device. A real version would write `climate.set_temperature`, a device write outside the schedule-preview path. In the prototype it is a clearly labelled mock, and nothing reaches HA (tested: `callWS` count stays 0).

## What was built

- `frontend/src/ring.ts` (lazy chunk): panel, steppers, mock Set / Back, the outer band, focus handling, aria. `card.ts` only gains `declare` lines, so the eager bundle doesn't change.
- `frontend/e2e/run.mjs`: the old tap tests now go through "Today's plan". New tests: panel at 280 and 360 px (fits, 44 px targets, band shows, Set → mock, tap outside closes, Back → mock, **no HA calls**); manual override; keyboard (Enter → focus on +, Set, Esc → focus back on ring, aria label); read-only users get the panel without "Today's plan"; a second tap mid-opening reverses without a jump; reduced motion fades only.
- This folder: `index.html` (single file, no network), `src/` + `build.mjs`, `measure.mjs` + `measurements.json`, `shots/`.

## Measurements

`npx pnpm run check`: tsc, 8 unit tests, build within budget, **35/35 e2e**.

Sizes (gzip): eager card **20.0 KB, unchanged** (15.3 + 2.5 + 2.2). Ring chunk **4.0 → 6.3 KB, lazy** (lazy total ≈ 26.7 of 35 KB). Prototype page 45.9 KB.

Frame timing on the prototype, 390×844 touch, rAF deltas (`measure.mjs`):

| Run | open/step/set/close: p50 / p95 / max (frames >20 ms) | 5× interrupted open: p95 / max | hold-slide scrub: p95 / max |
|---|---|---|---|
| Chromium, 4× CPU throttle | 16.7 / 16.7 / 16.8 ms (0 of 67) | 16.8 / 16.8 (0 of 251) | 16.8 / 16.8 (0 of 403) |
| Chromium | 16.7 / 16.8 / 33.3 ms (1 of 65) | 16.7 / 16.7 (0) | 16.8 / 16.8 (0) |
| WebKit | 16 / 19 / 19 ms (0 of 69) | 19 / 19 (0) | not run (no CDP touch) |

Tap to fully open (spring above 0.99, including Playwright overhead): 263–289 ms. One spring drives opacity and transform only, so a second tap reverses from where it is. Network requests from the prototype: none.

## Risks and what I could not verify

- **Device semantics.** Whether this thermostat ends a manual override at the next schedule change is assumed from the existing "until" display and not verified; the next-change time is computed from the stored schedule. If the device keeps overrides until it's told otherwise, "until 17:45" would be a lie without an HA-side restore, and the restore fails if HA is down.
- **Writes outside the preview path.** Shipping direction 1 means the card calls `climate.set_temperature`. That is a deliberate change to the "never writes" rule, scoped to the live target and not to the schedule. It's the person's decision, not mine.
- **Panel over the week.** It covers 2–4 day bars while open. In day mode it hides the chart until closed.
- Planners now need two taps to reach "go to now".
- Not tested on a real phone, in the iOS Simulator, or on a kiosk tablet. iOS haptics use the existing switch trick and weren't felt. Headless frame timing is capped at vsync and doesn't reflect a real mid-range GPU. Dark theme is only covered by the existing e2e theme check, not looked at with the panel open.
