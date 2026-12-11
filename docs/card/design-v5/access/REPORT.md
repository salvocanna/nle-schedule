# Round 5, accessibility and input-model lens: the ring and the pencil

## The lens, and what it made me notice

One question for every gesture: can someone who can't make it still find what it does, and get there? That covers finger, mouse, keyboard, screen reader, switch device, and an untaught wall tablet. Reading the live card (v0.3.1) that way turned up four things:

1. **A screen reader can't hear the schedule at all.** The ring is `aria-hidden`; day rows read only "Tuesday, 8 setpoints. Open to edit." Times and temperatures exist only as colour and position, so a read-only user can't hear them at all.
2. **The header is a live region (`role="status"`) wrapped around a button.** Room-temperature changes can be announced as fragments.
3. **The pencil fails silently.** While edits are pending it is `disabled`. It can't take focus, and its explanation is a hover-only tooltip: on a phone or kiosk the tap does nothing and nothing says why.
4. **The pencil icon makes a false promise.** It says "edit", but editing happens by tapping a day; it really opens another view, a list.

The person asked for "hold and/or tap, which could yield different experiences". From this lens there is one hard rule: **hold may change how long something stays, never what it is.** A meaning that only exists behind a long press is unreachable by keyboard, switch or screen-reader double-tap, and nobody is ever shown it exists.

## Proposals, ranked

### 1. The ring grows into "Today" (tap pins it, hold peeks it). The pencil becomes a list button that explains itself. **Built.**

| Element | Input | Card state | What happens |
|---|---|---|---|
| Ring | tap / click / Enter / Space | any (week, a day open, edits pending, read-only) | The ring grows from where it sits into a **Today panel**: a large ring with hour marks and the now dot, a summary ("Now 10:40: scheduled 19.5° until 17:45. Inside 20.4°."), and today's periods as a text list, "now" marked. Focus moves in; the rest of the card is inert. ✕, Escape or a tap outside closes it; focus returns to the ring. |
| Ring | press and hold 320 ms | same | The **same panel, as a peek**, only while held; it shrinks back on release. Focus doesn't move. Its hint, "Release to close. Tap the ring to keep this open", teaches the tap. |
| Ring | a scroll that starts on it | any | Nothing opens. The page scrolls (measured 81 px). |
| Ring | a trembling finger (±4 px) during hold | any | Still a hold, so it peeks. |
| Panel "Edit today" | tap / Enter | admin; week or a day open | Opens (or slides to) today's chart with the current period's setpoint selected **and focused**, so arrow keys work at once. The panel notes "Includes your changes (not sent)" when relevant. |
| Panel "Edit today" | | read-only | Not shown; the panel is the only place a read-only screen-reader user can hear today's schedule. |
| List button (was the pencil) | tap / Enter | no pending edits | Opens the list editor as before. |
| List button | tap / Enter | edits pending | **Never a dead tap**: focusable, `aria-disabled`, dimmed. Tapping it sets the bar caption to "preview or discard your changes first", rings the Preview button, and announces it. |
| List button | | read-only | Hidden, as before. |
| Everything | | reduced motion | The panel fades in place, no growth or travel; peek and pin unchanged. |

The ring is a real `<button>` named "Today's schedule. Room 20.4 degrees. Holding to 19.5°, until 17:45.", with `aria-expanded`; the header is no longer a live region. Rows read "09:45 to 17:45, 19.5°", the current one `aria-current="time"`; Tab stays in the open panel. Kiosk: no hover needed, 44 px targets, no timed close (WCAG 2.2.1), and a tap outside only closes, so a stray touch can't open a day behind it.

### 2. The ring as "jump to now" (tap opens today's chart, scrolled to the current period). Remove the pencil, and put "List" in the day view's nav.

Fast for the owner, but nothing for read-only or screen-reader users (a second way into the same day row), and it buries the list editor. Its useful part survives as "Edit today".

### 3. Hold the ring for a temporary boost or override.

What a dial invites, but it writes to the device outside the preview flow (ruled out), behind an uncued gesture.

### Rejected directions

- **Tap and hold meaning different things** (for example tap = today, hold = edit mode). The hold half is invisible and unreachable, and on iOS fights text selection. "Different experiences" became *transient vs pinned*: same content, nobody loses anything.
- **Removing the pencil outright.** The list editor (native `<dialog>`, spinbuttons) is the best non-visual editing path; the chart's handles work but are dense.
- **A tooltip or toast to explain the locked pencil.** Tooltips don't exist on touch; the bar caption puts the explanation where the fix is.
- **Auto-close after N seconds**: fails slow readers and magnifier users.

## What I measured

Scripts: `measure/measure.mjs` (results in `measure/results.json`), plus 8 new e2e checks in `frontend/e2e/run.mjs`. They ran on the built prototype at a 390×844 phone viewport. Chromium used 4× CPU throttling.

| Flow | Chromium 4× CPU | Chromium, reduced motion | WebKit |
|---|---|---|---|
| Tap → open | 44 frames, mean 16.67 ms, max 16.8, 0 over 20 ms, 0 long animation frames | max 16.8, 0 over 20 | max 19.0, 0 over 20 |
| Close | max 16.8, 0 over 20 | max 16.8 | max 19.0 |
| Interrupted (open, close at 90 ms, reopen at 180 ms) | max 16.8, 0 over 20; scale changes course smoothly (largest frame-to-frame change in scale velocity 0.028) | 0 | max 19.0; 0.030 |
| Hold → peek → release | peeks while held, gone after release, never pinned | same | same, with a mouse (also released outside the ring) |

Gestures (Chromium, CDP touch): still hold 600 ms → peek; trembling hold (±4 px every 30 ms) → peek; vertical scroll from the ring → nothing opens, page scrolled 81 px; tap with 5 px wobble → pinned; 250 ms press → pinned (a tap); tap right after a peek → pinned. That last one was a real bug the measurements caught: Chromium sends no `click` after a long touch press, so my "swallow the click after a peek" flag stuck and ate the next tap. Fixed, with an e2e regression test.


- **Requests:** none, in all three runs.
- **Size:** the panel is a lazy chunk, `today-*.js`, 4.9 KB gzip, preloaded when idle (read-only users too). I made `build.mjs` count `chunks/today-` as lazy. Entry: **20,478 of 20,480 bytes**.
- **`npx pnpm run check`:** typecheck, 8 unit tests, 31/31 e2e (new: 280/768 px tap, keyboard focus order, touch hold with tremble, scroll-from-ring, Edit today focusing the 09:45 setpoint at 10:40, read-only, reduced motion, the explained list button).

## Risks, and what I could not verify

- **The entry budget has 2 bytes of headroom.** Any addition breaks the build unless the budget rises or more moves to lazy chunks; decide before merging.
- **Real screen readers weren't run.** Roles and names were checked through Playwright, not VoiceOver or TalkBack; `aria-current="time"` support varies.
- **No real phone, and no iOS Simulator run.** WebKit was desktop Playwright with a mouse. iOS long-press suppression (`-webkit-touch-callout`, `user-select`, cancelled `contextmenu`) is untried under a finger. No haptic for the peek on iOS; the growing ring is the cue.
- **Discoverability:** the legend hint "Tap a day or the ring" is admin-only (as before); read-only users find the ring by cursor, focus ring and press-scale.
- **First touch before the chunk loads:** events queue in order and the hold counts from the real touch-down, but on a slow first load the panel can appear a beat late.
- **Follow-up, not built:** fuller day-row names ("Monday: from 06:30 21°, …") would make the week itself readable.

## Files

- `index.html`: self-contained prototype (real card, sample schedule, emulated preview, read-only and dark toggles); `dist/demo.js` is the same bundle. Rebuild: `node ../docs/card/design-v5/access/build.mjs` from `frontend/`.
- `measure/measure.mjs`, `measure/results.json`: the numbers above.
- Card changes: `frontend/src/today.ts` (new), plus `card.ts`, `styles.ts`, `ui.ts`, `build.mjs` and `e2e/run.mjs`.
