# The daily ring: interaction design (round 6)

**Top pick: two grips.** Where your thumb lands decides what the ring does. Hold the **number** in the middle and slide up or down: you change the heat for the period you're in now, in 0.5 °C steps. Hold the **ring** itself and slide round: you look through today, as before. Taps are unchanged. The prototype is `index.html` here; open it on a phone.

## What the lens made me notice

On a phone the ring is 92 px across (80 px under 330 px of card width), and a fingertip is about 40 px.

- **About two targets fit.** The band is ~8 px thick and its centre line ~220 px round, so at most five 44 px targets fit along it. A day has 4–9 periods, often ~9 px each, so you can't tap or grab one. Precision has to come from **angle and travel, not aim**, which is why the existing scrub (finger may wander outside the ring) works.
- **What's left is centre versus rim.** A ≥ 44 px disc in the middle is a second target, visibly separated by the ring. The rim already reads as time (it's a clock). The centre shows a temperature and does nothing.
- **The thumb hides what it holds**, so feedback must appear beside the ring. The header readout already does that.
- **Vertical already means temperature** in this card's day chart (drag up = warmer). Twisting for temperature would make "round the ring" mean both time and heat.
- **"Warmer now" is the commonest thermostat intent.** Today it takes opening a day, finding the point and dragging it.

## Directions, ranked

**1. Two grips (built).**

| Gesture | Week view | Day chart open | Read-only |
|---|---|---|---|
| Tap | open today | glide to today → select point in effect → deselect | hint |
| Hold **hub** (≤ 0.66 R, ≥ 44 px across), slide up/down | heat for now's period, 16 px per 0.5 °C; release = one pending change | same; chart follows | acts as rim |
| Hold **rim**, slide round | look through today; release springs to now | same | same |
| Touch moves before the hold | page scrolls, nothing arms | same | same |
| Mouse/pen drag | no hold: hub = heat, rim = time | same | rim |
| Keyboard on the ring | ←/→ look; **↑/↓ heat of the period at the dot**; Enter = tap; Esc = back | same | ←/→ |
| Screen reader | native range "Heat to now, in today's schedule" after the header (VoiceOver/TalkBack swipe up/down), valuetext "18.5°, from 08:30 until 12:00" | same | hidden |

**2. Grow into a clock.** A tap turns the ring into a ~280 px dial. Drag a handle round for time, outward for warmer. It's honest direct manipulation, but it **duplicates the day chart** (which already edits in place with zoom, steppers and undo), adds ~6–8 KB, and needs a second interruptible morph. Worth it only if it replaced the chart.

**3. Scrub, then go there.** Letting go opens that period in the chart. Cheap, but it breaks "let go = come back". Telling look from go needs a pause-to-commit (slow, invisible) or letting go outside the ring (undiscoverable). Keyboard users already get it via → … Enter.

**4. Twist the knob.** Collides with the time scrub, which uses the same motion; it would need a mode switch. Rejected.

**5. Ring as the week.** The ring is plainly today (now-dot, "inside"), and day navigation already exists. Rejected.

**6. Boost (temporary override).** The right *meaning* of "warmer now", but it **needs writing to the device**: a service that sets a temporary target. The hub gesture is already in place for it: the release readout could offer "just now" vs "every Tuesday" once that service exists. Proposed only.

(Two-finger gestures were rejected at once: two fingers don't fit on 92 px.)

## Why two grips

- It adds without taking away: tap, scrub and keys behave as before, and every existing ring test passes unchanged.
- One rule: **hold the number to change the number, hold the ring to move along the ring.** Up = warmer, as in the chart.
- Two targets, each ≥ 44 px. Precision comes from travel (16 px per step, with hysteresis), not from aim.
- The commonest intent takes one gesture from the glance view, and it ends as an ordinary pending edit: undo, the changes bar, Preview → `nle_schedule.preview_set_schedule`. **Nothing is sent.**
- Occlusion is handled: the header shows "now 09:45–17:45 · 21.5° · was 19.5°" beside the thumb, and the period's arc is highlighted and recoloured live.

**What it changes:** the **stored schedule** for that period (every week), not "just now". The wording says so ("Changed · not sent yet · Preview to check"). If the period started yesterday (before today's first setpoint), the readout says "from Mon 22:00". If a manual override is on, the hint reads "override on: applies later".

## Feel

- **Intent:** a 320 ms hold for touch. Moving more than 8 px first means scroll. After arming, `touchmove` is cancelled.
- **Steps:** value = start + Δy/16 px × 0.5. A step changes only 0.7 of a step past the current value, so a resting finger never flickers. It is clamped to 9–32 °C, with a haptic bump past the limits.
- **Every frame:** the number leans up to 7 px toward the next step, and pops with a haptic tick on each step. Arming thunks.
- **Interruptible:** the hub's layers and the readout are springs. A new hold during the 1.6 s after release continues from wherever they are.
- **Reduced motion:** no scale, lean or pop. Values and crossfades stay.

## Measurements

`measure.mjs` runs on the prototype; raw output is in `measurements.json`. Chromium: CDP touch with **4× CPU throttle**. WebKit (Playwright build 2388): mouse pointer, since it has no touch-move input or throttling.

| | Chromium 4× | WebKit |
|---|---|---|
| Hub drag frames p50/p95/max | 16/17/20 ms, 0 over 20 | 16/18/20 ms, 0 over 20 |
| Rim scrub frames p50/p95/max | 16/17/20 ms | 16/17/19 ms |
| Travel between steps, slow slide | 16, 16, 16, 16 px (first at 12) | same |
| Frames the shown step trailed the finger | 13/408, never 2 in a row (recorder ordering) | 0/123 |
| Trembling finger ±3 px, 1.5 s | one value, no change | same |
| Max hub opacity jump per frame when re-grabbed mid-fade | 0.12 | 0.135 |
| External requests | none | none |

`npx pnpm run check`: **37/37 pass**. Six checks are new:

- a slow slide gives exactly 19.5→20→20.5→21→21.5, and the preview holds one `set_temp`;
- tremble under 4× throttle changes nothing;
- a scroll that starts on the number scrolls the page;
- grabbing again during the after-release display continues from the new value;
- ↑, → then ↓, and the range input each change the right setpoint, with announcements;
- for read-only users the hub scrubs and the range is hidden.

**Sizes (gzip):**

- Eager card: **20,476 / 20,480 B** (+2 B, a renamed chunk import).
- Ring chunk: 4.1 → **6.1 KB**, lazy (lazy total 26.3 / 35 KB).
- Prototype: one file, 46 KB.
- I'm not asking for a budget change for this work. But with 4 B left, nothing more can go eager. I'd raise the eager budget by 1–2 KB so that fixes to the card itself stay possible.

## Risks and what I couldn't verify

- **No real finger, no real phone.** Touch is synthetic (CDP). I didn't run iOS Safari or the companion WebViews. The hold-then-drag scroll cancel relies on the same path as the existing scrub.
- **Hub versus rim at 80 px.** The rim band around the hub is thin, so a thumb aimed at the ring's inner edge may get heat instead of time. This needs testing with people. Fallbacks: a smaller hub (0.55 R), or cues that show at press, before arming.
- **Discoverability.** The ▲▼ cues appear only once armed; nothing at rest says the number can be held. A one-time hint for admins may be needed.
- **Meaning.** People may expect "warmer now" to be temporary. The wording guards against this; proposal 6 is the real fix and needs a device-write service.
- If a new schedule arrives during a hold, the commit targets the setpoint by its UI id and does nothing if it's gone (untested).
- Haptics are untested on hardware.
