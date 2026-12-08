# Performance review: schedule card proposals A / B / C

Reviewer lens: 60 fps gestures on low-end Android and older iPhones (including the HA companion app webview), rendering technology, re-render gating, bundle size, memory, and gesture robustness. These are estimates from the proposals and the data shape. None of it has been measured yet. The verification plan below says what to measure.

## Scored comparison (1 = poor, 5 = best)

| Criterion | A ribbon + day editor | B zoomable curve | C agenda + panel |
|---|---|---|---|
| Drag smoothness at 60 fps (low-end touch) | 4 | 2 | 4 |
| Steady-state render cost / DOM size | 4 | 3 | 5 |
| Fit with `hass` update gating | 4 | 2 (history stream, morphing) | 5 |
| Bundle cost on every dashboard load | 3 (both editors in the card) | 3 | 5 (panel lazy) |
| Gesture robustness (iOS Safari, HA webview) | 3 | 1 | 4 |
| Animation cost (compositor-only?) | 3 (shared-element cross-fade) | 2 (path morph + inertia) | 4 (height animation is the only layout one) |
| Memory / leak risk | 4 | 2 | 4 |
| **Total (/35)** | **25** | **15** | **31** |

**Verdict.** The data is tiny: 51 setpoints a week, about 8 KB of JSON, 5–9 per day. So raw rendering speed decides nothing. What decides is how often we render, how much JS ships on every dashboard load, and how much custom gesture code has to survive iOS and the companion webview. C wins on all three. The card is a small read-only component that loads on every page, and the editor is a lazily loaded, full-screen surface where drags don't fight dashboard scroll. A's vertical block timeline and list mode are the best editing interaction, so they should go into C's editor. B should be dropped as a primary design: pinch, inertia, path morphing and a recorder `history/stream` subscription are the riskiest and most expensive items in all three proposals, for a "glance" benefit the ribbon gives more cheaply. Keep only two static ideas from B: the ghost-original overlay in review, and a dashed line for the override target.

## Key findings

### [High] Gate on `hass`, never render on it
`hass` is reassigned on every state change in the whole instance. On a busy install that is several times a second. Do not declare `hass` as a reactive Lit property. Use a plain setter that compares the `State` object **references** of the handful of watched entities: `sensor.*_schedule`, `*_scheduled_target`, `*_next_schedule_change` and the climate entity. HA replaces a State object only when that entity changes, so a reference check is O(4) and needs no hashing. Re-parse `days` only when `schedule.state` (the 12-char hash) changes. The coordinator polls every 5 min, so in practice that is rare. Everything else (the "now" line, "until 17:45") is driven by one 60 s timer aligned to the minute. Pause that timer on `visibilitychange` and when the card is off-screen (IntersectionObserver). **Target: zero Lit updates per unrelated `hass` push.**

While a drag or an edit session is open, a changed hash must not re-render the model under the finger. Hold it and show "schedule changed on device, reload?" when the session ends.

### [High] Drag must bypass the template
In both A and C, a drag that calls `requestUpdate()` on every `pointermove` re-runs the template, diffs it and lays out the timeline, which is 64 px/h × 24 h of blocks. Instead:
- `setPointerCapture`, then write `transform: translateY()` to the dragged handle and the time bubble inside a single rAF per frame (store the latest event and coalesce).
- Snap to 15 min in JS. Commit to the immutable model once, on `pointerup`.
- Handle `pointercancel` and `lostpointercapture`, which is what iOS sends when the webview steals the gesture. Restore the original state on both.
- Use `touch-action: none` only on handles and `pan-y` on the scroller, so vertical scroll stays native and compositor-driven.
- A's "300 ms hold elsewhere" must cancel on more than 8 px of movement, or it fights scroll.
- Never read layout (`getBoundingClientRect`) inside `pointermove`. Cache the scroller rect and the px-per-second ratio on `pointerdown`.

### [High] B's custom gesture stack is the biggest risk
Two-finger pinch plus pan plus inertia plus rubber-band means re-computing an SVG path and repositioning 51 absolutely positioned handles with text on every frame. Text and layout invalidation, not the path maths, blow the 16 ms budget on a Moto G-class device. iOS also sends its own `gesturestart` events, the companion app has edge-swipe and pull-to-refresh, and the HA sidebar swipe competes. The `history/stream` overlay adds a long-lived websocket subscription per card instance with unbounded growth unless it is trimmed. It is not worth it.

### [Medium] Bundle: the card loads everywhere
`add_extra_js_url` injects the card JS into **every** frontend page load, not only dashboards that use it. So the card entry must be small, and the editor must be lazy.
- Lit 3 core (`lit-element` + `lit-html`) is about 6 KB gzip, which is acceptable. HA's own Lit copy is not a stable export, so bundle our own. Vanilla saves only about 5 KB and costs correctness in templating. Keep Lit, and do not use `@lit/task`, decorators metadata or polyfills.
- esbuild with `--bundle --minify --format=esm --splitting --target=es2020,safari15`, with the editor behind `import()`. Mark `sideEffects`, and avoid date libraries: `Intl.DateTimeFormat` is enough. No charting library.
- HA internal elements (`ha-textfield`, `ha-dialog`) are lazy-registered by HA. Use them only after `customElements.whenDefined()` with a timeout fallback to native inputs, or they cause layout shift or a blank control.

### [Medium] Animation choices
- **Use** FLIP on transform/opacity for at most 9 blocks per day, which is cheap. Use the Web Animations API (`el.animate`) so that animations can be cancelled on a new drag (`anim.cancel()`). Don't stack CSS transitions.
- **Use** the bottom sheet as `transform: translateY` with `will-change` set only during the transition.
- **Avoid** C's animated `height` on row expand, which is layout per frame. Use `grid-template-rows: 0fr → 1fr` with no other layout work, or a clip-path/transform reveal. With 7 rows either is fine, but cap it at 200 ms.
- **Avoid** A's shared-element cross-fade (two full trees alive at once), the View Transitions API (not in iOS < 18), SVG path morphing, and `filter`/`box-shadow` animation.
- `prefers-reduced-motion` should turn every `animate()` call into a zero duration.

### [Medium] Responsiveness without thrash
Container queries (Safari 16+) cover layout. Use one ResizeObserver on the card root only to pick a **quantized** breakpoint (`narrow` < 320, `phone` < 600, `wide`) and px/h. Re-render only when the bucket changes, never on every pixel. Do not write styles from inside the RO callback that change the observed box, which causes "ResizeObserver loop" errors in HA's console.

### [Low] Memory
- Untouched entries copied by reference makes the immutable model cheap. Cap undo at 100 snapshots.
- Remove timers, observers and window listeners in `disconnectedCallback`, and re-add them in `connectedCallback`. HA detaches and reattaches cards on view switches and in edit mode.
- One ribbon/sparkline SVG path per day (≤ 9 segments). No canvas: it buys nothing at this size and loses hit-testing, text crispness and accessibility.

## Recommended combined design and stack

- **Card (always loaded):** C's agenda layout ("Now" header, override badge, a row per day for 7 days). The day visual is A's colour ribbon built from flex `div` segments, not SVG, so labels and tap targets come for free. Below 320 px it falls back to C's text summary. Tapping a row expands a setpoint list. An Edit button lazy-loads the editor.
- **Editor (lazy chunk, shared by an in-card full-screen sheet and the optional panel):**
  - Phone: A's vertical DOM timeline at 64 px/h, with 44 px handles, plus A's list mode and bottom-sheet steppers.
  - ≥ 900 px: C's 7-column week grid on the same block component.
  - Drop A's 2D point drag. 2D drag on a 32 px/h step chart is imprecise and adds a third layout.
- **Review:** the diff list, with B's ghost-original as a static overlay on the day view.
- **Stack:** Lit 3 + TypeScript + esbuild ESM with code splitting, Pointer Events, WAAPI and container queries, plus a pure `model.ts`.

### Budgets

| Budget | Target |
|---|---|
| Card entry chunk | ≤ 15 KB gzip (hard gate 20 KB) |
| Editor chunk | ≤ 25 KB gzip (hard gate 35 KB) |
| Card first render (4× CPU throttle) | ≤ 30 ms scripting, no long task |
| Re-renders per unrelated `hass` push | 0 |
| Drag: JS per frame (4× throttle) | ≤ 4 ms; frame ≤ 16.7 ms; 0 long tasks (> 50 ms) |
| Input latency pointerdown → handle moves | ≤ 1 frame; INP p95 ≤ 100 ms at 4× throttle |
| Editor open (tap → interactive, chunk cached) | ≤ 150 ms at 4× throttle |
| DOM nodes, card / editor | ≤ 300 / ≤ 1 500 |
| Heap growth after 50 open/close cycles | < 1 MB retained |

## Automatable Playwright performance checks
1. **Bundle gate:** fail the build if the gzip size of each chunk exceeds the budget, using an esbuild metafile plus zlib.
2. **`hass` churn:** push 500 unrelated `hass` objects and assert the render count (an instrumented `updated()` counter) is 0, then one schedule-hash change gives exactly 1.
3. **Scripted drag:** with CDP `Emulation.setCPUThrottlingRate(4)`, run a 60-step touch drag. Use a `PerformanceObserver('longtask')` count of 0, and rAF timestamps for p95 frame time ≤ 20 ms and dropped frames < 5 %.
4. **Input latency:** `event` timing entries (`durationThreshold: 16`) during taps and drags. Assert p95 ≤ 100 ms.
5. **No re-render during drag:** the `updated()` count during the drag is 0 until `pointerup`.
6. **Pointercancel robustness:** dispatch `pointercancel` mid-drag and assert the model is unchanged and no handle is stuck.
7. **ResizeObserver:** resize 280→1280 px in 20 steps. Expect no console "ResizeObserver loop" errors and at most 3 bucket re-renders.
8. **Leaks:** mount/unmount 50 times, force GC (`HeapProfiler.collectGarbage`), and assert the heap delta, `getEventListeners(window)` count and active timers return to baseline.
9. **Reduced motion:** `emulateMedia({reducedMotion:'reduce'})`, then `document.getAnimations()` has zero-duration animations only.
10. **Byte-identity under perf:** after a scripted drag, the preview payload's untouched entries deep-equal the originals.

Real-device spot check (not automatable in CI): run the drag on a low-end Android device and an iPhone SE/XR in the companion app, using a remote-inspector performance trace.
