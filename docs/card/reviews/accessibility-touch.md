# Review: accessibility and touch ergonomics (A / B / C)

Baseline: WCAG 2.1 AA, plus 2.2's 2.5.7 Dragging Movements and 2.5.8 Target Size as design goals. Touch targets: 44 × 44 px minimum.

| Criterion (1–5) | A ribbon + day editor | B zoomable curve | C agenda + panel |
|---|---|---|---|
| Touch ergonomics (targets, drag vs scroll, one hand) | 4 | 2 | 4 |
| Screen reader + keyboard | 4 | 1 | 4 |
| Reduced motion | 4 | 2 | 4 |
| Discoverability | 3 | 1 | 5 |
| Glance load (reading what's next) | 3 | 2 | 5 |
| 280 px width | 4 | 2 | 5 |
| **Total / 30** | **22** | **10** | **27** |

**Verdict.** Build C's agenda as the glance surface. Put A's editor in it, list-first, as a modal opened from the card (full-screen on phones). Don't build a separate panel. B's core interaction fails 2.5.1 (pinch and path gestures), 2.5.7 and discoverability, and it needs a hidden parallel list for screen readers anyway, so that list should be the main UI. From B, keep only the ghost-vs-edited view in the review step. Drag stays a progressive enhancement on A's vertical timeline. Every edit must be possible with taps and keys alone.

## Density check (real schedule, aggregate only)
Each day has 6–10 stored entries, continuation entries included. On the busiest days, 3 fall inside one 3 h window. The minimum gap is 60 min, and 105 min on the sparse days. Every day spans about 21–23 h. So: at A's 64 px/h, the tightest pair is 64 px apart, enough for non-overlapping 44 px handles. At 280 px, a 24 h strip is about 10 px/h, so labels rarely fit and colour carries everything. That fails 1.4.1 unless text is added.

## Combined design

### 1. Card (glance): from C, with A's override header
- **Now block:** "21.5° until 17:45, then 22°", as text, at least 20 px. Override badge as text plus icon ("Override: 23°"), not colour alone (1.4.1).
- **Day rows**, starting today, as a `<ul>`. Each row is a native `<button aria-expanded>`, at least 48 px tall. Its accessible name is spoken text: "Tomorrow, 5 changes, 18 to 22 degrees".
- **Sparkline:** `aria-hidden`, hidden below 360 px.
- **Expanded row:** an `<ol>` of `07:45 · 21.5°` items, in `tabular-nums`.
- **Cut** A's colour strips as the default: colour-only at 280–360 px, tooltip undiscoverable. Opt-in at ≥ 768 px only, as `role="img"` with a text summary.
- **Cut** the indefinite "next change" pulse (2.2.2, if it lasts more than 5 s). Use a static marker instead.

### 2. Editor: A's day editor, in a native `<dialog>` opened by "Edit" (card) or a row's "Edit day"
- `showModal()` gives top layer, inert background and Escape for free (iOS Safari 15.4+), with no dependency on the internal `ha-dialog`.
- **Size:** below 600 px, full-screen (`100dvh`, with `env(safe-area-inset-*)` padding). At 600 px and wider, centred, at most 720 px wide.
- `aria-labelledby` points to the heading "Edit Tuesday".
- **Day navigation:** Prev / Next `<button>`s (44 px) plus a chip row in a `role="radiogroup"` (or a plain set of buttons with `aria-pressed`).
  - **Cut** swipe-on-header: it collides with iOS edge-back and the HA app's drawer swipe.
- **Default view, every width: the list (A's list mode, promoted).** Each row is: time button (≥ 72 × 44), temperature (−) (+) buttons (44 × 44 each), Delete (44 × 44, hidden for continuation entries; don't show it disabled).
  - At 280 px: 16 px padding × 2, then 72 + 64 (value) + 44 + 44 + 8 px gaps = 248 px. It fits on one line.
- **Timeline toggle** (A's vertical 64 px/h view). Blocks are `<button>`s that open the entry sheet. Drag is an extra on top.
  - The drag handle is a 44 px hit strip, centred on a 4 px visible line, with `touch-action: none`. The body gets `touch-action: pan-y`, and the scroller gets `overscroll-behavior: contain`, so the companion app's pull-to-refresh doesn't fire.
  - **Cut** long-press-to-add: it fights iOS callout and is undiscoverable. Use a visible "+ Add setpoint" button, fixed at the bottom within thumb reach.
  - When two handles would sit less than 48 px apart (gap under 45 min), disable drag for both and route edits through the sheet.
- **Cut** A's ≥ 600 px 2D step-chart editor (diagonal slips, double code). At ≥ 768 px, show list and timeline side by side.

### 3. Entry sheet (time + temperature)
- It is a second `<dialog>` (bottom sheet visual), opened over the editor. Opening it moves focus to the time control. Closing it returns focus to the block or row that opened it. If that entry was deleted, focus goes to the next row, or to "+ Add".
- **Time:** `role="spinbutton"` with `aria-valuemin=0`, `aria-valuemax=85500`, step 900, and `aria-valuetext="07:45"`.
  - Arrow keys: ±15 min. PageUp/PageDown: ±1 h. Home/End: the neighbour clamps.
  - Visible −15 / +15 buttons (44 px) for touch.
- **Temperature:** `role="spinbutton"`, step 0.5, `aria-valuetext="21.5 degrees"`, with ± buttons.
  - Spinbutton, not slider: values are discrete and exact, and a 280 px track gives about 2 px per 0.5 °C.
- **Cut** "wheel/slider" from A's sheet. One input method per value is enough.
- **Validation:** duplicates and clamps show an inline `role="alert"` message, linked by `aria-describedby`.
- **Dismissal:** Close button (44 px) and Escape; drag-down is optional.

### 4. Review changes
- Opened as a `<dialog>`. Focus goes to its heading.
- The diff is an `<ol>` of plain sentences ("Tuesday: 17:45 changed from 21.8 to 22.5 degrees"). B's ghost curve sits above it as `aria-hidden`.
- The PUT goes in a `<details>`.
- The "Nothing was sent" banner is `role="status"`, so it is announced when the preview service responds.
- Edits in the editor announce through one polite live region ("17:45 set to 22 degrees"). Undo and redo announce too.

### 5. Motion
Transitions run 150–250 ms and become instant under `prefers-reduced-motion: reduce`. **Cut** B's inertia, rubber-band and morphing: they are core to B, so turning them off degrades it.

### Do not build
- B's pinch and zoom editing.
- B's history overlay (`history/stream` cost and visual clutter).
- C's separate `panel_custom`. That's a second surface, and admin gating can be done by hiding "Edit" for non-admins instead.
- Dependency on internal `ha-*` inputs. Use native elements styled with HA theme variables.

## Acceptance tests (Playwright, mocked `hass`)
1. At 280, 360, 768 and 1280 px: `@axe-core/playwright` reports 0 violations for the card, the editor, the sheet and the review, each open.
2. No horizontal scroll at 280 px: `scrollWidth <= clientWidth` on `ha-card` and on the editor.
3. Every interactive element in the card, editor and sheet has a bounding box of at least 44 × 44, or at least 44 px spacing (2.5.8 check, as a script).
4. Keyboard-only: Tab to a day row, press Enter (expands, `aria-expanded=true`), Tab to Edit, press Enter. Then `document.activeElement` is inside the dialog, and its heading is "Edit <day>".
5. Focus trap: Tab or Shift+Tab 30 times while the editor is open, and focus never leaves the dialog. Escape closes it, and focus returns to the opener.
6. Entry sheet: ArrowUp on time changes `aria-valuetext` by +15 min. Arrows clamp at the neighbour − 15 min. PageUp is +1 h. A duplicate time shows a `role=alert` message.
7. Temperature: ArrowUp is +0.5. `aria-valuetext` matches `/\d+(\.5)? degrees/`.
8. Delete is absent on continuation entries. After a delete, focus lands on the next row.
9. Touch (`hasTouch`, 360 px): a vertical swipe on the timeline body scrolls the timeline (its `scrollTop` changes) and doesn't move any setpoint. A drag on a handle moves it in 15-min snaps, and the live region announces the new time.
10. Every change made by drag can also be made with clicks alone: the same edit done via the sheet produces an identical `preview_set_schedule` payload.
11. Review: after one edit, the payload differs from the original only in that entry. All other entries are deep-equal, raw floats unchanged. The `role=status` banner text appears.
12. `emulateMedia({ reducedMotion: 'reduce' })`: `getAnimations()` is empty after opening the sheet or expanding a row. No infinite animations exist on the card in either mode.
13. At 200 % zoom at 360 px, no row text is clipped (`scrollWidth <= clientWidth`).
14. The now block, override state and each row summary exist as text (colour independence).

## Needs manual testing (not automatable)
VoiceOver in iOS Safari and the companion app (spinbutton gestures, `<dialog>` inert); TalkBack (handles must not steal double-tap-hold); one-handed reach on a large phone.
