> **Correction (2026-12-10):** this report says NLE had no touch drag on phones. That is true only of the *schedule timeline* bubbles. NLE's round **thermostat dial** works fully on touch (relative ring drag, ~18 px per 0.5 °C, haptic tick per step, hold-to-repeat ± at 200 ms then 100 ms after 1 s). See [SYNTHESIS.md](SYNTHESIS.md).

# Design v2, touch lens: direct manipulation of setpoints

Prototype: `prototypes/touch/` (vanilla JS + shadow DOM, about 6.6 KB gzip with CSS). `test.mjs` runs 13 Playwright checks (all pass) using real touch sequences through Chromium's gesture and scroll pipeline (CDP `Input.dispatchTouchEvent`, `hasTouch`/`isMobile`), plus mouse and keyboard. Screenshots: `prototypes/touch/shots/`.

## 0. What the reference does, and why it is not enough

The NLE dashboard's schedule editor (read from the archive; no data copied) has:
- one horizontal row per day, with 24 h across the row width;
- each setpoint as a 24 px gradient dot with a whole-degree label above it;
- in edit mode, a Framer Motion `drag="x"` with `dragElastic: 0` and `dragMomentum: false`. The time is snapped to 15 min **only on release**, so you don't see the snapped value while you drag. A hover tooltip is all you get;
- **drag is disabled on mobile** (`drag: isEdit && !isMobile`). On a phone you tap the dot, and a dialog opens with `<input type=time step=900>` and `<input type=number step=1>` (whole degrees);
- temperature cannot be dragged at all. There is no undo and no keyboard path for the drag.

At 360 px that is **about 2 px per 15-min step**, which is why drag is off on mobile. Keep its calm (no momentum, no elastic); beat it on touch, live snapped feedback, temperature by drag, and 0.5 °C steps.

## 1. Top ideas (what the user sees and touches)

### 1.1 Choice of surface: the per-day vertical step curve (picked)

```
 06 ─────────────────────────────    time runs DOWN (scrolls, 64 px/h = 16 px per 15 min)
 06:30 ━━━━━━━━━━━━━━━━━━━(20.5°)    temperature runs RIGHT: bar length = temp
       ████████████████████          the bars' right edges ARE the temperature-over-time curve
 08:30 ━━━━━━━━━━━━(18°)  ◌          ◌ = ghost of the value before the drag
       ███████████        ┌──────┐
       ███████████        │ 19.5°│  ← value pill, 72 px above the finger
 12:00 ━━━━━━━━━━━━━(19°) └──────┘
```

It is the 2D "temperature over time" curve editor turned 90°, so it fits a phone:
- **Time is vertical**: the axis a phone scrolls for free, 16 px per 15-min step, and the timeline the card already has.
- **Temperature is horizontal**, so a temperature drag is **orthogonal to scrolling**. It can start instantly with no long-press (§1.3).
- **The bubble sits on the curve** (at the setpoint's time, at the bar's end). One 44 px target per setpoint carries both of its values.

Rejected:
- **Horizontal 24 h curve (the NLE layout)**: about 2–4 px per step on a phone, so it needs pinch-zoom plus horizontal scrolling. Keep it for a ≥ 1024 px week overview at most.
- **Radial 24 h dial**: a 300 px dial gives about 10 px per 15 min at the rim and worse inside. Circular drags are hard one-handed, and windows that cross midnight read badly. A dial is great for *one* value: use it, if at all, inside the single-setpoint sheet.

Tablet and desktop: the same column, repeated (3 days at ≥ 900 px, 7 at ≥ 1280). Gain doesn't depend on the drawn scale (§1.4), so narrow columns lose no precision.

### 1.2 Gesture map

| Start on | Touch / pen | Mouse |
|---|---|---|
| Bubble, slide sideways | **Temperature, immediately** once 6 px horizontal-dominant (`|dx| > 1.5·|dy|`) | Temperature after 3 px, axis by dominance |
| Bubble, slide vertically without holding | **Native scroll** (we let go after 8 px) | Time, after 3 px |
| Bubble, **hold 350 ms** (≤ 8 px wobble) | Bubble "lifts" (scale 1.22, spring overshoot), light haptic, pill appears. Then the first 10 px decide the axis: sideways = temperature, up/down = time. **The axis stays locked** until you lift | n/a |
| Time chip (left gutter), hold 350 ms | Time only | Time after 3 px |
| Tap bubble or chip | Opens the existing setpoint sheet (± buttons, delete) | Same |
| Escape during a drag | n/a | Cancel |

350 ms is shorter than the platform long-press (about 400–500 ms) yet far longer than any scroll start. A ring grows over the 350 ms so the hold is visible.

### 1.3 Scroll vs drag

- The scroller and the bubbles are `touch-action: pan-y`. Vertical intent goes to the browser, which scrolls natively with momentum. Horizontal intent comes to us as pointer events, with no long-press needed. Tested.
- Once armed (after the long-press), we must block the vertical scroll that `pan-y` would allow. `touch-action` can't change mid-gesture, so a **non-passive `touchmove` listener calls `preventDefault()` while a drag owns the finger**. That is the standard long-press-to-drag technique, and it works in iOS WKWebView and Android WebView. Tested.
- **Hand pointer capture to the bubble itself**, not to an inner node. In the prototype, the implicit touch capture on the inner `.dot` produced a `lostpointercapture` that bubbled up and cancelled every drag. The fix: children get `pointer-events: none`, and we only react to `lostpointercapture` when `target === currentTarget`.
- `overscroll-behavior: contain` on the timeline, so the page and dialog only scroll from outside it, or once it reaches its end (tested: the page scrolls).
- Long-press side effects: `-webkit-touch-callout: none` and `user-select: none` on the timeline. `contextmenu` is `preventDefault`ed while a gesture is live (Android fires it at about 500 ms).
- Keep 20 px clear of the screen's left edge for horizontal starts (Android back gesture). The gutter is 64 px, so bubbles never sit there.

### 1.4 Precision: distance per step, dead zones, acceleration

**Temperature uses relative gain, not absolute position.** The drawn scale varies (a 360 px phone vs a 140 px week column), but the feel shouldn't:

| | Touch | Mouse |
|---|---|---|
| px per 0.5 °C when slow | **18 px** | **12 px** |
| Activation slop | 6 px horizontal | 3 px |
| First step fires at | 0.7 step (≈ 13 px; the slop counts, so there's no dead travel) | ≈ 8 px |
| Hysteresis | ±0.2 step: you need to pass 0.7 of a step to change value and 0.7 back to return, so a finger resting on a boundary never flickers | same |

Acceleration (pointer-ballistics style, smoothed over 3–4 events):

```
gain = 1 + 1.5 · k²,  k = clamp((v − 0.25) / (1.2 − 0.25), 0, 1),  v in px/ms
```

Below 0.25 px/ms, which is a slow, deliberate slide, the gain is exactly 1×: 18 px per half degree, as the user asked. A flick tops out at 2.5×, so 10 °C → 25 °C (30 steps) takes about 216 px instead of 540. No separate fine mode: **slow already is the fine mode**. Measured in the prototype: 120 px slow = +3.0 °C, the same 120 px fast = +3.5 °C.

**Time is 1:1 with the track**: 16 px per 15 min, same hysteresis, no acceleration. The boundary must stay under the finger. Edge auto-scroll: within 56 px of the scroller's top or bottom, scroll at up to 0.7 px/ms, scaled quadratically by depth. The finger-to-time mapping includes the scroll delta. Tested: about 400 px scrolled in 0.7 s, and the time stayed inside its neighbours.

Clamps: temperature stays within 9–32 °C. Time stays between the previous setpoint + 15 min and the next − 15 min. At a clamp, the accumulator is pinned to the limit, so **reversing responds instantly** with no dead travel back. You get one `heavy` haptic per clamp hit, not one per frame (tested).

The scale is frozen while you drag. In the prototype the domain is the day's min − 2 °C to max + 2 °C, at least 8 °C wide. Re-fitting it mid-drag would move everything under the finger.

### 1.5 Feedback the finger can't hide

- **Value pill**: 28 px digits plus `from 08:30 · was 18°`, **72 px above the contact point**. With no room above it moves 64 px to the side; it stays inside the card; with a mouse it sits 18 px up-right of the cursor. It grows 0.6→1 in 160 ms (`cubic-bezier(.34,1.56,.64,1)`).
- The **bubble lifts** (scale 1.22, deeper shadow) and pops to 1.08× for one frame per step: the visual tick that iOS Safari needs.
- The **bar edge** animates per step (140 ms), so the curve ratchets rather than smears. A dashed **ghost ring** marks the original value.

### 1.6 Cancel by dragging away

- Temperature: move **72 px off the axis** (vertically). Time: move **96 px sideways**.
- In the cancel zone, the pill turns grey and reads `18° / release to cancel`, the bubble goes dashed and 45 % opacity, the curve shows the original value, and you get a `medium` haptic on entry. Coming back resumes the live value. Releasing there commits nothing and fires a `warning` haptic (tested).
- Also cancelled: Escape (mouse or keyboard), `pointercancel`, and a real loss of capture.

### 1.7 Haptics

- **Fire HA's own event: `window.dispatchEvent(new CustomEvent("haptic", { detail: "selection" }))`**, which is what HA frontend's `forwardHaptic()` does. The companion apps turn it into **native** haptics on **iOS and Android**, so the iOS app gets a Taptic tick despite WKWebView having no `navigator.vibrate`.
- Mapping: `selection` per step, `light` on arm, `heavy` at a clamp, `medium` entering the cancel zone, `success` on commit, `warning` on cancel. Throttle to one per 40 ms when flicking.
- Fallback outside the app (no `externalApp` / `externalBus`): `navigator.vibrate(6)`, which only Android Chrome honours. iOS Safari gets the visual tick only; skip the undocumented iOS 18 switch-input hack.

### 1.8 Undo

- **One gesture = one op = one undo entry.** Intermediate values never reach the stack, and the op is the existing `set_temp` / `move` shape (tested: the ops list holds exactly one entry per drag).
- After each commit a toast `08:30 · 18° → 20°  [Undo]` slides up for 5 s (`role=status`, polite). Ctrl/Cmd+Z and Shift+Z work outside a drag. This plugs into the card's existing undo/redo.
- Keyboard steps on the same control within 1.2 s merge into one entry, so three ArrowRights undo as one (tested).

### 1.9 Keyboard and screen reader

- Each bubble holds a visually hidden **native `<input type=range step=0.5>`** and each time chip one with `step=900`, with `aria-label="Temperature from 08:30"` and `aria-valuetext="20 degrees"` / `"08:30"`. **VoiceOver and TalkBack adjust native ranges reliably**; `role=slider` on a div is shaky on iOS. Focus rings show on the bubble via `:focus-within`; Up/Right = warmer or later.
- The existing **list view stays the canonical accessible editor**. Drag is never the only way to make a change.

### 1.10 Motion budget and reduced motion

The only animated properties are transform, opacity, and the bar's `width` (one element per step, not per frame). `prefers-reduced-motion` drops all transitions, the hold ring and the lift scale. It keeps the pill and the ghost, because those are information, not decoration.

## 2. How to build it in this stack

- Port the prototype's state machine (`idle → pending → (temp | armed) → (temp | time) → commit | cancel`) into `editor.ts` as a `SetpointDrag` Lit `ReactiveController` (about 200 lines): Pointer Events, `setPointerCapture` on the bubble, a non-passive `touchmove` guard on `.tl-scroll`, and a rAF loop only while time-dragging near an edge.
- **During a drag, write styles directly (`transform`/`left`/`width`) and never call `requestUpdate()`.** Commit through the existing `_do([op], announcement)` on pointerup, as `_onHandleUp` does today. This keeps the perf review's "≤ 4 ms JS per frame" budget.
- Replace today's 88×44 `touch-action: none` handles, which grab the finger when a scroll starts on them, with bubbles that are `pan-y` plus long-press. The old `DRAG_MIN_GAP` (45 min) rule becomes a layout rule instead: bubbles closer than 44 px get nudged vertically with a leader line, and stay draggable.
- Haptics: a 10-line `haptic()` helper in `shared.ts` (HA event first, `vibrate` as fallback).
- No library. `motion`'s drag (roughly 15–20 KB gzip with gestures) has no detents, gain curves or cancel zones, and the springs needed here are three CSS `cubic-bezier`s.
- Size: about 6.6 KB gzip for the prototype, CSS included. The Lit port should be ≤ 5 KB in the **lazy editor chunk** (9 → about 14 KB, budget 35). The glance card is unaffected.
- Tests: port `test.mjs` into `frontend/e2e/`. Its `touch()` helper (CDP touch events) is the only reliable way to exercise scroll-vs-drag in Playwright, because `page.touchscreen` only taps.

## 3. Risks and trade-offs

- **Horizontal = temperature must be learned** (thermostats go up for warmer). Bar length makes "longer = warmer" obvious, and the armed pill reads `⟷ temperature · ↕ time`. Up = warmer would need horizontal time, which doesn't fit a phone.
- **Two gestures on one bubble** (immediate sideways, or hold then either axis) could surprise someone. The axis lock and the hold ring make the mode visible. If testing shows confusion, drop "hold then sideways" and keep "hold = time", "slide = temperature".
- **The `touchmove` `preventDefault` after a long-press** relies on no uncancelled move having started a scroll during the hold. The 8 px hold slop sits below Chromium's and WebKit's scroll slop. Verified in Chromium; **verify on a real iPhone (companion app) and an Android kiosk** before shipping.
- CDP touches are coalesced per frame, so tune the gain constants (one `CFG` object) on a device.
- **Dense clusters** (15-min neighbours) need the nudge-and-leader layout, which the prototype doesn't do yet.
- RANGE (heat-cool) setpoints: give the bubble two halves (min on the left, max on the right). Or keep RANGE sheet-only, as the list does today.

## 4. Ranked shortlist

**Must**
1. Vertical day timeline with temperature as a horizontal step curve. Each setpoint is one 44 px bubble on the curve.
2. Sideways slide = temperature, immediate, `touch-action: pan-y`. Vertical swipes always scroll.
3. Hold 350 ms then up/down = time (1:1, 16 px per 15 min), axis locked, edge auto-scroll, plus a non-passive `touchmove` guard.
4. 18 px per 0.5 °C on touch, 12 px with a mouse, ±0.2 step hysteresis, clamps with instant reversal.
5. A value pill 72 px above the finger, plus a ghost of the original value.
6. One gesture = one op = one undo entry, with an Undo toast. Hidden native range inputs for keyboard and screen readers; the list view stays.
7. Haptics through HA's `haptic` window event (native on both companion apps), falling back to `vibrate`, plus a visual tick.

**Should**
8. Velocity gain up to 2.5× (k² ease-in).
9. Drag-away cancel zones (72 px / 96 px) with a grey "release to cancel" pill.
10. At ≥ 900 px, 3 to 7 day columns with the same gestures.
11. Nudge plus leader line for bubbles closer than 44 px.

**Skip**
- Radial dial for schedules, and a horizontal 24 h curve on phones.
- `navigator.vibrate` as the primary haptic path, and the iOS switch-input haptic hack.
- Framer Motion / `motion` for drag. A mouse-wheel step on bubbles (it fights page scroll; keyboard covers it).
- Pinch-zoom of the time axis (64 px/h is already a comfortable 16 px per step).

## Appendix: tests

`node docs/card/design-v2/prototypes/touch/test.mjs`: 13/13 pass. The checks are slow slide (3 steps, 3 ticks, no scroll), acceleration, vertical swipe scrolls, hold → time 1:1, axis lock, cancel zone, chip time drag, edge auto-scroll, neighbour clamp + single heavy haptic, mouse + Escape, keyboard merge + Ctrl+Z, dark/reduced-motion tablet + page scroll, and idle renders. Shots: `prototypes/touch/shots/*.png`.
