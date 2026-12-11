# Ring and pencil: a motion designer's pass

Prototype: [`index.html`](index.html) (self-contained, sample schedule, no network). Card changes are in the same commit. `npx pnpm run check` passes 31/31.

## The lens, and what it made me notice

- **The thumb hides the ring.** The 92 px ring sits top-left. A thumb on it covers it, so nothing a gesture reveals can live inside the ring. The header text beside it stays visible, so the readout goes there.
- **A ring is a dial, so it invites rotation.** Its 24 hours run clockwise, and the natural motion is to slide round it. With angle-based input, moving further out makes the same finger travel cover less time: precision with no mode switch.
- **A tap that only opens today repeats the "Tue" row.** A tap on the ring earns its place only if it gets closer to *now* each time: week → today → the setpoint in effect → let go.
- **The pencil broke spatial continuity.** It sat in the header and opened a full-screen list dialog about a schedule the user hadn't yet chosen. Every other edit in the card happens where the user is looking: on the day.
- **A hold must not fight scrolling.** A vertical swipe that starts on the ring must still scroll the dashboard.

## Proposals, ranked

### 1. Tap = go to now; hold and slide = look through today; pencil moves to the day (built)

| State | Tap ring | Hold ring (320 ms) and slide | Pencil |
|---|---|---|---|
| Week view | Today's day opens (the same slide as tapping the row) | Scrub today: the dot follows the finger, the header reads "at 17:45 · 22.0° · 17:45–22:00", the matching arc thickens, a marker moves on today's bar. Release springs the dot back to now; nothing opens | Gone from the header |
| A day open (not today) | Glides the short way to today | Same scrub; the open day stays put | "List" button beside "Add point", opens the list editor for that day |
| Today open | Selects the setpoint in effect now; tap again to deselect | Same scrub | Same |
| Edits pending | Same as above (navigation only, never writes) | Same scrub; it reads the *saved* schedule plus pending edits, as the bars do | "List" disabled, title "Preview or discard changes first" (unchanged rule) |
| Read-only user | Shows a hint for 2.2 s: "Hold the ring and slide round it to look through today" (days don't open for this user) | Scrub works: looking writes nothing | Not shown |
| Reduced motion | No press scale; the day still opens | No scale, no sweep: the dot jumps with the finger and snaps home on release | — |
| Mouse / pen | Click = tap | Dragging past 8 px scrubs at once (no hold needed) | — |
| Keyboard | Ring is a focusable `role=button`. Enter or Space = tap | ←/→ step 15 min, Shift ±1 h, Home/End; Escape or blur returns to now | Tab reaches "List" in an open day |
| Screen reader | Label: "Today. Press to go to now. Arrow keys look through the day." `aria-describedby` reads the day: "Today: 19.0° until 17:00, …" | Each arrow step updates the readout text | Button "Edit as a list", `aria-haspopup=dialog` |

Details that make it feel right under a finger:

- **Tap vs hold** is decided at 320 ms. Touch movement over 8 px before then cancels the hold and leaves the scroll to the browser (`touch-action: pan-y`). Once armed, the card captures the pointer and blocks the scroll.
- **Arming** gives a short haptic thunk where supported, a 7% scale-up, and dims the other arcs. The dot flies from now to the finger on a decaying offset spring, then tracks it 1:1. The finger never chases the dot.
- **Precision by distance.** On the ring the time snaps to 30-minute steps. Slide out beyond 1.7× the ring radius and it switches to 15-minute steps; it returns to 30 only below 1.45×, so the switch doesn't flicker. A light haptic tick fires when the readout crosses into a new setpoint.
- **Release** springs home the short way round midnight, carrying the fling velocity. Touching again mid-return catches the dot where it is, with no jump.

### 2. Tap toggles a centre readout (rejected)

A tap swaps "20.4° inside" for the target. The thumb hides the change until it lifts, and it adds a hidden state.

### 3. Hold the ring for a temporary boost (rejected)

It writes to the device, which the brief rules out.

### 4. The ring unrolls into a radial editor (rejected)

Dragging arcs on the ring to edit times. A second editor, less precise than the day chart, under the thumb.

### Pencil: other options

- **Keep it in the header:** it keeps the discontinuity described above.
- **Remove it entirely:** this loses the list editor, which is the keyboard-friendly and copy-day path.
- **Turn it into an edit-mode toggle:** this adds a mode to a card whose v4 design avoids modes.

Moving it into the open day keeps the feature and puts it where editing already happens.

## What I measured

[`measure.mjs`](measure.mjs) drives the built bundle with Playwright and writes [`measurements.json`](measurements.json). Chromium ran at **4× CPU throttle** with CDP touch sequences; a rAF recorder logs frame times, finger-to-dot angle and long animation frames.

| Scenario | Frames (mean / max) | >20 ms | LoAF | Other |
|---|---|---|---|---|
| Slow scrub (touch) | 16.67 / 16.8 ms | 0 | 0 | finger→dot mean 0.35°, max 1° (≤0.53 px at the ring) |
| Fast flick | 16.67 / 16.8 | 0 | 0 | max 6° = one 8 ms input event behind |
| Release return | 16.67 / 16.8 | 0 | 0 | settles in 39 frames, max 17°/frame |
| Interrupted return | 16.67 / 16.8 | 0 | 0 | re-armed, max 13.8°/frame, no jump |
| Tap opens today | 16.67 / 16.8 | 0 | 0 | — |
| WebKit, mouse scrub | 16.67 / 19 ms | 0 | 0 | finger→dot mean 0.81°, max 1.76° |

- **Tap vs hold** (press durations): 60, 150, 250 and 300 ms each counted as a tap and opened today. 340, 400 and 600 ms each counted as a hold: they scrubbed and no tap fired.
- **Tremble** (90 events of a held finger):
  - ±1 px: 0 readout changes, on the ring or outward.
  - ±3 px: 4 changes on the ring and 2 outward. It armed in both cases.
  - Before I added a 2 Hz smoothing filter to the readout, ±1 px already flipped it.
- **Scroll from the ring:** a vertical swipe starting on the ring scrolled the page 147 px. The ring stayed idle and no day opened.
- **Budget:**
  - Eager card: **20,474 of 20,480 bytes** gzip; it was 20,318 before.
  - The ring is a lazy 4.1 KB chunk, loaded at idle or on the first touch.
  - `build.mjs` now uses esbuild's metafile, so the eager total includes the shared chunks the entry imports statically.
- **Bug found by measuring:** under throttle a hold armed then cancelled itself (the SVG child's `lostpointercapture` bubbled to the dial after capture moved). Fixed, with an e2e test.
- **Side fix:** the day inspector stayed tabbable in week view. It is now `inert` when no day is open.

Seven new e2e ring tests cover these cases. Screenshots: [`shots/ring-scrub-360.png`](shots/ring-scrub-360.png), [`shots/prototype-today-webkit.png`](shots/prototype-today-webkit.png).

## Risks, and what I could not verify

- **No real device.** Every touch figure comes from CDP-emulated touch in Chromium. WebKit was driven by mouse only. iOS Safari's long-press callout and magnifier are suppressed with `-webkit-touch-callout:none`, `user-select:none` and a `contextmenu` preventDefault, but that is unverified on an iPhone. The haptics rely on a switch-input trick that is iOS-only and also untested.
- **Discoverability of the hold.** Nothing on the ring says "hold". Read-only users get the hint on tap; editors don't, because their tap does something useful. A one-time hint after the first few taps may be worth testing.
- **Tremble at ±3 px still flips the readout** a few times on the ring. Sliding outward helps. A heavier filter would make slides feel laggy.
- **First touch before the lazy chunk loads** only loads it: that first hold or tap does nothing.
- **Budget headroom is 6 bytes.** The next eager change will need to move something lazy.
- **Semantics.** A `role=button` taking arrow keys is unusual (`slider` fits arrows, not the tap); it needs a VoiceOver/TalkBack pass. The header's `role=status` also announces scrub changes, which may be chatty.
- **Inside Home Assistant:** I could not test the HA dashboard's own edit mode, or other cards' gestures alongside this one.
