# Design v2 · Motion and spatial continuity

Lens: how each state change moves. The "framer motion feel" comes from four mechanics:

1. **Springs**, not durations.
2. **Interruptible with velocity**: tap again mid-flight and it turns around, never snaps.
3. **Layout animation (FLIP)**: add, remove or reorder, and everything else glides.
4. **Exits**: removed things leave visibly.

Today there are 150–220 ms CSS tweens and a `pop` keyframe. The FLIP in `editor.ts` measures `getBoundingClientRect()`, which includes running transforms, so a second edit mid-animation snaps. It also has no exits and re-measures every row on every Lit update.

Prototype: [`prototypes/motion/`](prototypes/motion/) (`python3 -m http.server` in that folder, then open `index.html`; it has slow-mo ×5, reduced-motion and dark toggles). Frame sequences are in [`prototypes/motion/shots/`](prototypes/motion/shots/). They were captured by pausing and seeking every animation, so they are deterministic.

---

## 1. Top ideas (what the user sees and touches)

### Spring vocabulary (use only these four)

Parameters follow SwiftUI: *response* is the period in seconds of the undamped oscillation, *damping* is the ratio (1 = no overshoot).

| name | response / damping | overshoot | looks done at (~1 %) | used for |
|---|---|---|---|---|
| `container` | 0.44 s / 0.88 | 0.3 % | ~300 ms | row → editor, day expand, review sheet |
| `layout` | 0.36 s / 0.84 | 0.8 % | ~260 ms | FLIP moves, list slide-in, pill indicator, toast |
| `snappy` | 0.26 s / 0.92 | ~0 | ~180 ms | enters, digit roll, chevron |
| `soft` | 0.32 s / 1.0 | 0 | ~220 ms | scrims, opacity, fade-through |

Input is never blocked. These springs are nearly critically damped on purpose: a heating schedule should feel precise, not bouncy. Visible bounce (damping 0.7, about 5 % overshoot) is kept for releasing a dragged temperature marker, where it reads as a detent.

Rule for exits: **exits are short ease-in tweens (90–120 ms) and do not need to be interruptible. Enters and moves are springs.** Exits run at roughly 0.7× the enter time.

### T1 · Glance → day expands (in place)

- Pressing a row scales it to 0.985 (160 ms, CSS `:active`).
- The rows below the tapped one FLIP down on `container`. The newly shown list fades and rises 10 px on `container`, delayed 40 ms. The chevron rotates 0→90° on `snappy`.
- Collapse runs the same motion in reverse. The list becomes an absolutely positioned ghost that fades out *underneath* the rows sliding up, so nothing pops.
- Expanding a second day collapses the first in the same FLIP pass, so all rows move once, together.
- Frames: `shots/3-expand-dark-phone.png`.

This replaces the `grid-template-rows` transition, which animates layout every frame and cannot be interrupted cleanly.

### T2 · Day → editor: container transform (the hero, prototyped)

The editor must not pop in as a generic modal. **The day block you touched becomes the editor.**

```
 t=0             t≈80ms                 t≈170ms                t≈340ms
┌───────────┐   ┌───────────┐          ┌───────────┐          ┌───────────┐
│ 19.5°     │   │░19.5°░░░░░│          │ Edit Wed ✕│          │ Edit Wed ✕│
│┌Today────┐│   │┌─────────┐│          │ Wed Thu … │          │(Wed)Thu … │
││███▒▒░░██││   ││███▒▒░░██││ ribbon   │[███▒▒░░██]│ ribbon   │[███▒▒░░██]│
││• 06:30 …││   ││ (fading)││ stays    │ − 06:30 + │ grows    │ − 06:30 + │
│└─────────┘│   ││         ││ glued    │ − 08:15 + │ into the │ − 08:15 + │
│ Tomorrow  │   │└─────────┘│          │  ⋯ (stag- │ editor   │ …         │
│ ███▒▒░░██ │   │░Friday░░░░│          │   gered)  │ header   │ [Review]  │
└───────────┘   └───────────┘          └───────────┘          └───────────┘
```

What happens on tapping "Edit today":

- **Shell.** The `<dialog>` opens immediately at its final size. Its `clip-path: inset(… round r)` springs from the day block's rectangle to the full dialog: full screen on phones (radius 16→0), centred 560 px on desktop (16→22). The spring is `container`.
- **Content rides the container edge.** The editor content is translated by the clip's top-left offset on the same spring, so the header grows out of the row instead of being uncovered by a wipe.
- **Shared element.** The day's colour ribbon (28 px in the card, 44 px in the editor) FLIPs with `translate + scale` and `transform-origin: 0 0`. It is the visual anchor that tells you this is the same thing, now bigger.
- **Fade-through.** A clone of the glance row sits inside the growing container and fades out on `snappy`. The title fades in from 30 ms. Without it, the first build flashed a blank frame.
- **Stagger.** The day pills, the first 8 setpoint rows, Add and Review fade in and rise 14 px, 70 ms + 24 ms × i. The cap is 8 so a tall list doesn't trickle.
- **Backdrop.** The `::backdrop` fades 0→1 on `soft`, through WAAPI's `pseudoElement` option.
- **Close** runs the same springs back. **It closes into the row of the day you are looking at now**: if you switched to Friday inside the editor, it shrinks into Friday's row. That keeps the spatial model honest (`shots/1b-close-into-other-day-phone.png`). The clone fades back in from 110 ms, so the hand-off to the real row cannot be seen. Focus returns to that row.
- **Interruption.** Pressing ✕ or Esc mid-open reverses with the current velocity; there is no restart. `shots/1c-interrupt-phone.png` shows it reversing from 140 ms into the open.
- **Focus** moves into the dialog on the first frame. Frames: `1-open-phone.png`, `1d-open-desktop.png`.

### T3 · Setpoints: add / delete / reorder / undo (prototyped)

- **Delete.** The row leaves as a ghost: it slides 28 px left, shrinks to 0.94 and fades on `snappy`, like a swipe-away. Its neighbours close the gap on `layout`. An Undo toast rises 120 % → 0 on `layout`. (`2a-delete`)
- **Undo** puts the same row back where it was. It enters with opacity plus scale 0.94→1, 60 ms after its neighbours start opening the gap, so the gap opens and then the row lands.
- **Reorder.** When a time edit moves a setpoint past a neighbour, that row *lifts*: z-index goes up and it gets a 24 px blur shadow. Both rows glide past each other on `layout`, and the shadow drops at 420 ms. (`2b-reorder`)
- **Add.** Rows below and the Add button FLIP down, and the new row scales in. (`2c-add`)
- **Temperature ±.** The number rolls like an odometer. The old value leaves upward when warming and downward when cooling, the new one arrives from the other side on `snappy`, and the chip colour cross-fades over 220 ms. The direction carries meaning: up is warmer.
- Mashing + is safe. Each FLIP re-bases from the row's *visual* position and keeps its velocity, so a row passing two neighbours in a row moves in one continuous motion.

### T4 · Day switching inside the editor (direction-aware, prototyped)

- The pill indicator glides between days, like Framer's `layoutId`. It uses `translate + scaleX` (composited), not `left/width`. Rapid taps re-base mid-flight.
- The list uses a shared X axis. The old list leaves toward the past (going to a later day: it moves left 32 px and fades in 110 ms, ease-in). The new list arrives from the future side, 40 px → 0 on `layout`, delayed 50 ms. Going backwards mirrors it. (`2d-day-switch`)
- **Should (not prototyped):** horizontal swipe on the list. The content follows the finger with a 0.3 rubber band at the week's ends. On release, if velocity is over 500 px/s or the drag passes 35 % of the width, it commits; the spring starts with the finger's velocity (`springTo` already takes it).

### T5 · Review sheet

This should use the same container-transform motif. The **"Review changes" button grows into the sheet**:

- Clip from the button's rectangle and pill radius to the sheet, on `container`.
- The change list staggers in at 20 ms per item.
- On a phone the sheet gets a grab handle. Drag it down to dismiss: past 30 % of its height or over 600 px/s it closes with the release velocity, otherwise it springs back.
- The "Preview only: nothing was sent" banner is static. Never animate the safety message.

### T6 · Small things

- Now-line: a 600 ms tween each minute instead of a jump.
- Live device update: ribbon cross-fades over 200 ms.
- Header undo/redo: the affected row gets a 600 ms accent pulse and scrolls into view.
- Temperature-marker drag (the touch lens owns it): the marker follows the finger through a critically damped spring (response 0.12 s), which filters jitter without lag ("not oversensitive"). It snaps to 0.5 ° detents and settles at damping 0.7 on release.

### Reduced motion (`prefers-reduced-motion: reduce`)

- Nothing translates, scales or clips. Spatial springs resolve instantly.
- Anything that is opacity-only becomes a 120 ms linear fade. The editor and sheets cross-fade in 120 ms.
- No stagger, no digit roll. Colour changes stay.
- Enforced inside `springTo`, so components cannot forget it. Playwright `reducedMotion: 'reduce'`: 2 animations on open instead of 17, same end states and focus return.

---

## 2. How to build it in this stack

### Stack evaluation (measured: esbuild 0.28 `--minify`, gzip -9, Motion 15.0.2)

| option | gzip | springs | interruption keeps velocity | FLIP / layout | exits | works in our shadow DOM + top-layer dialog |
|---|---|---|---|---|---|---|
| **`spring.js` (this prototype)** | **1.7 KB** | analytic → CSS `linear()` | **yes** | yes (`flip()`) | yes (`ghostOut()`) | yes |
| Motion `motion/mini` `animate` | 3.3 KB | needs `spring` from `motion`: **5.7 KB** with spring + stagger | no (WAAPI restart from current value) | no | no | yes |
| Motion `animate` (hybrid) | **30.3 KB** | yes | yes | no (layout is React-only) | no | yes |
| Motion `animateView` (VT wrapper) | 6.7 KB | via VT | no | snapshots | yes | inherits VT limits below |
| View Transitions API | 0 KB | CSS easing only | **no**: a new transition skips the running one (snap) | raster snapshots | yes | **names inside shadow trees are ignored** |
| React 19 + `motion/react` (for real `layout`/`AnimatePresence`) | **127.6 KB** | yes | yes | yes | yes | a rewrite |

**What I tested on View Transitions** (Chromium 149, Playwright):

- `document.startViewTransition()` produced groups only for `root` and light-DOM names. `view-transition-name` on elements inside a shadow root, `:host` included, was ignored.
- Every element we own sits several shadow roots deep inside HA (`home-assistant` → `hui-view` → … → card), so document-level VT cannot name anything in our card.
- Element-scoped VT (`el.startViewTransition`) *does* work inside a shadow root in Chromium 149.
  - It cannot reach the editor, because the editor is a top-layer `<dialog>`.
  - I know of no WebKit implementation.

Also: `::view-transition-*` styling needs document-level CSS a card does not own; the overlay swallows input; bitmap snapshots stretch text in a row → editor morph; and HA may run its own transitions on the same document. Same-document VT ships in Chrome / Android WebView 111+, Safari / WKWebView 18.0+, Firefox 144+. Support is fine; the model does not fit.

**Recommendation: own a ~1.7 KB `spring.js` (WAAPI + FLIP + analytic springs).** Do not take Motion and do not take View Transitions.

Motion's vanilla build adds only velocity-preserving interruption over this, for 30 KB. Its 3–6 KB mini build lacks exactly that, plus layout and exits: the parts that feel like Framer.

`spring.js` (`prototypes/motion/spring.js`, about 130 lines) is:

- `solve()`: closed-form damped spring, giving position and velocity at time t, for both under- and critically damped springs.
- `curve()`: samples it into a CSS `linear(…)` easing (about 60 points per second of motion) on a plain 2-keyframe `el.animate()`, so transform, opacity and clip-path stay on the compositor. `linear()` allows overshoot.
- `springTo(el, channel, from, to, frame, opts)`: if the channel is running, it reads value **and** velocity from `anim.currentTime`, projects the velocity onto the new path and springs on from there. Options: `keep`, `keepFrom` (FLIP), `pseudo`, `delay`, `done`.
- `flip(root, selector, mutate)`: positions from `offsetLeft/Top` (transform-free) plus the in-flight translate, so it is re-entrant.
- `ghostOut(el, frame)`: an AnimatePresence-style exit using a frozen, `aria-hidden`, `pointer-events:none` clone.

Platform floor:

- `linear()` easing: Chrome 113, Safari 17.2, Firefox 112. Older engines get `cubic-bezier(.2,.8,.2,1)` through a `CSS.supports` check. They still animate, just without spring shape.
- Individual `translate`/`scale` properties: Safari 14.1+.
- If WAAPI `pseudoElement` is missing, wrap the backdrop fade in a `try` (the backdrop then appears instantly).

**Bundle:** card 12 → about 13.7 KB (limit 20); the editor shares the chunk. **No budget change needed.**

### Wiring into Lit

- `src/motion.ts`: a TS port of `spring.js`, shared by card and editor.
- **Container transform API.**
  - `card._openEditor(day)` passes `origin: HTMLElement` (the `li.day`) to `editor.open()`.
  - The editor runs `animateShell()` right after `showModal()`.
  - On close it fires `nle-editor-closing` with `{day}`; the card answers with that day's `li` and un-hides it at the end. Hide origins with `visibility:hidden` so they stay measurable.
- **Lazy chunk latency.** `await import("./editor.ts")` sits between the first tap and the first frame. Prefetch on `requestIdleCallback` after first render and on `pointerdown` of Edit (9 KB).
- **FLIP in Lit.** `repeat()` is already keyed by `s.key`.
  - Snapshot in `willUpdate` only when `_groups` or `_day` changes, and ghost the rows whose keys are about to disappear there (Lit removes them during `update`).
  - Apply in `updated`, or call `flip(root, sel, async () => { this.requestUpdate(); await this.updateComplete; })` as-is.
- **Testing.** `document.getAnimations()` **does not return animations targeting shadow-tree elements** (Chromium 149). Use `shadowRoot.getAnimations()`, then pause and seek as `capture.mjs` does.

---

## 3. Risks and trade-offs

- **We own physics code** (about 130 lines, subtle). Unit-test `solve()` (p(0)=0, v(0)=v0, p(∞)=1) and the velocity projection with `node --test`.
- **`linear()` generation** per start (≤60 points) is about 0.05 ms. Negligible, and the stagger cap of 8 bounds concurrency.
- **`clip-path` animation** is composited in recent Chromium. In WebKit it may run on the main thread. It is one element, so this is fine in practice. If an old Android kiosk stutters, fall back to opacity plus `scale(0.96→1)` from the origin's centre.
- **HA dialogs** (`ha-dialog`/`ha-md-dialog`): moving to them would need their surface element for the morph. Keep the native `<dialog>`.
- **First open without prefetch** starts the morph 1–2 frames late. Still fine; a pop would not be.
- **Motion fatigue:** four near-critical springs, nothing loops or breathes.

---

## 4. Ranked shortlist

**Must**

1. `src/motion.ts` (port of `spring.js`, 1.7 KB): springs on WAAPI with `linear()`, velocity-preserving retarget, reduced-motion enforced centrally.
2. Container transform from the day block into the editor and back, closing into the current day's row, with the ribbon as the shared element, fade-through and staggered content (T2).
3. List FLIP rewrite: re-entrant, ghost exits, lift on reorder, Undo re-entry (T3). This fixes the current snap-on-second-edit.
4. Prefetch the editor chunk on idle and on pointerdown.
5. Reduced-motion matrix as specified, checked by e2e (`reducedMotion: 'reduce'`).

**Should**

6. In-place day expand as a FLIP drawer (T1), replacing the `grid-template-rows` tween.
7. Direction-aware day switch plus the gliding pill indicator (T4). Swipe with velocity hand-off after that.
8. Review sheet grows out of its button, with drag-to-dismiss (T5).
9. Odometer temperature roll and chip colour cross-fade.
10. Deterministic frame capture in `frontend/e2e` (`shadowRoot.getAnimations()`, pause/seek), to catch motion regressions.

**Skip**

- **View Transitions API.** Shadow-tree names are ignored, it is uninterruptible, it blocks input and it stretches bitmaps. Revisit only if element-scoped VT ships in WebKit *and* can reach the top layer.
- **Motion's `animate`.** 30 KB buys only what 1.7 KB already does here.
- **Motion's `mini`.** No velocity hand-off.
- **React + `motion/react`.** 127.6 KB gzip, 6× the card budget, for `layout`/`AnimatePresence` that `flip()`/`ghostOut()` cover.
- **Bouncy springs everywhere, idle or ambient animation, parallax.**
