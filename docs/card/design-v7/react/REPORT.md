# Design v7: the card in React and motion

The card is rebuilt in React 19 and motion 15 (`motion/react`). The approved prototype (`c4ac917`) was vanilla TypeScript with its own spring engine. The element name, its config and the integration are unchanged. The card still never writes: every change ends as a pending edit, and Preview calls `nle_schedule.preview_set_schedule`, which sends nothing.

## Architecture

- **`card.ts`**: a 2 KB entry. It defines `<nle-schedule-card>`, opens a shadow root, and imports `app.tsx` on connect, replaying any config and `hass` that came earlier. Its own state is in `#private` fields, so no member clashes with HA's `hass`, `layout`, `preview`, `editMode` or `isPanel`.
- **`ctl.ts`**: one controller per card. It holds the schedule, pending edits, undo, mode, gesture state and every animated value. React subscribes to two small stores: `main` for edits and mode, `ring` for the finger. A 60 Hz gesture never re-renders the whole card.
- **`app.tsx`**: one React root per card, inside the shadow root.
- **`ring.ts`, `edit.ts`, `editor.tsx`**: gestures, day-chart editing and the list editor. Ring and edit load when the browser is idle after first render; the editor loads on first open.

Why: the controller carried over from v6 almost unchanged, so the gestures and their tests carried over too. React owns the markup; motion owns time.

## Motion and custom code

**Motion does:**
- Every spring. `sp.ts` is a 60-line adapter over `animateSingleValue`, which keeps velocity when retargeted, so a grab in mid-flight stays smooth.
- Enter and exit with `AnimatePresence`: the mode icon, the large dial, the notice, the sheet and the inspector.
- Style bindings with `useTransform`, so gestures write no DOM.
- Reduced motion with `MotionConfig reducedMotion="user"`.
- Layout animation for row reordering in the list editor.
- The frame loop.

**Stays custom:**
- **Gesture recognition**: hold before grab, movement before the hold scrolls the page, two grips, hysteresis. Motion's `drag`/`pan` start on movement and can't wait for a hold. The listeners are native with `passive:false`, because React's touch listeners are passive.
- **The ring arcs and the day-chart paths**: rebuilt from springing numbers each frame. Motion animates the numbers; drawing the geometry directly is cheaper.
- **The week-to-day morph**: one spring, so a swipe can interrupt it. A `layout` animation would lose the gesture's velocity.

The old `spring.ts` is deleted.

## Sizes (gzip)

| | v6 | v7 |
|---|---|---|
| Before first render | 19.9 KB | 1.1 KB entry + **147.0 KB view** |
| Later, on use | 12.9 KB | 18.4 KB |
| Total | 32.8 KB | 166.5 KB |

React DOM and motion are about 120 KB of the view. Motion's animation features load as their own chunk, which saved only 5 KB. In `build.mjs`, a three-phase size report replaces the old budget check.

## Load timings

From `perf/load.mjs`: Chromium, CPU slowed 4×, 360 px touch, cold cache, median of 7 runs.

| | v6 | v7 |
|---|---|---|
| Parse + compile, all card files | 11.1 ms | 62.6 ms |
| Evaluate, all card files | 69.5 ms | 110.7 ms |
| First render from navigation | 137 ms | **209 ms** (range 206–227) |
| First contentful paint | 144 ms | 200 ms |

On a real phone, add the time to download 147 KB instead of 20 KB. After the first load the files come from cache, but they are still parsed and evaluated each time.

## Gesture frames

From `measure.mjs`, using design-v6's method (CDP touch, CPU slowed 4×). Frame times are p50/p95/max in ms.

| | v6 | v7 |
|---|---|---|
| Hub drag | 16/17/20 | 16/17/26 (1 of 604 frames over 20 ms) |
| Travel per step | 16 px | **32 px**, every step |
| Frames showing a stale step | 0 | 0 |
| Resting-finger tremble | 1 value | 1 value |
| Regrab, max opacity change per frame | 0.122 | 0.117 |
| Rim scrub | 16/17/35 | 16/17/20 |
| **Release** | none | 16/17/17 over 559 ms; ends on the header dial's centre, 1.2 px overshoot |
| Network requests | none | none |

## Differences from the approved prototype

1. **Sensitivity**: 32 px per 0.5 °C instead of 16 px, as asked. The first step still needs 0.7 of a step (about 22 px).
2. **Release**, as asked. When the finger lifts, the large dial springs back into the header dial straight away, the readout fades, and the header's mode and target return. Only then does a notice appear under the header ("Heat to X° now, until HH:MM. Not sent yet."), with **Undo** and **Preview**. The screen reader hears it at the same moment. v6 instead kept the readout lit for 1.6 s with "Changed · not sent yet".
3. **The notice is new.** It shows in the week view while a heat change from the ring is pending. Undo removes it once nothing is pending. Preview opens the usual sheet, which sends nothing.
4. **Reduced motion**: motion turns off transform animations and keeps the fades, where v6 only stiffened its springs. So the large dial doesn't grow, and the release is a fade.

## Checks

`npx pnpm run check` passes: tsc, 8 unit tests, the build, and 42/42 e2e. The 40 old checks are ported. Two new ones cover the release (path back, header restored, notice, Preview, Undo) and the release under reduced motion. The slow-slide check now asserts 32 px between steps.

## Not verified

- A real HA dashboard and the companion apps; the checks use a mock `hass`.
- Touch on iOS Safari. Playwright's WebKit has no touch moves, so the touch-only large dial was never tested there.
- Download and parse cost on a real phone.
- Memory use, and several cards on one dashboard (each card has its own React root).
