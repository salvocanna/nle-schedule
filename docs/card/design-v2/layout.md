> **Correction (2026-12-10):** this report says NLE had no touch drag on phones. That is true only of the *schedule timeline* bubbles. NLE's round **thermostat dial** works fully on touch (relative ring drag, ~18 px per 0.5 °C, haptic tick per step, hold-to-repeat ± at 200 ms then 100 ms after 1 s). See [SYNTHESIS.md](SYNTHESIS.md).

# Design v2, layout lens: progressive disclosure and adaptive layout

Prototype: `prototypes/layout/index.html?state=glance|track|sheet|full|week` (plain HTML, no build). Screenshots in `prototypes/layout/shots/` at 280, 360, 768 and 1280 px, made by `prototypes/layout/shoot.mjs`. All values in the mock are invented.

## 0. What the current build gets wrong (from `frontend/e2e/out/shots`)

| Shot | Problem |
|---|---|
| glance-280 | The ribbon is removed under 320 px, so the glance becomes a list of words like "8 changes · 18–22.5°". The one thing the user asked to *see* is gone. A 12 px ribbon without labels still shows the shape of the day at 240 px. |
| glance-360 | The card is about 1,100 px tall: two phone screens for seven days. Today opens by default, and its setpoint list (dots in a 2-column grid) is **not connected to the ribbon**. The 05:45 dot isn't above the 05:45 segment, so the eye has to match colours. |
| glance-* | No hour axis, so positions can't be read. Labels show or hide unpredictably. "8 changes" spends 130 px on something nobody plans around. |
| glance-* | Two entry points ("Edit", "Edit today"), and neither starts from *what you touched*: you find the setpoint again inside a modal. |
| editor-360 | A full-screen modal: all context is gone. Every row shows four ± buttons and a trash can: 8 rows × 5 = **40 targets visible at once**, and at < 600 px the ± buttons are 36 px wide (`.ctl .btn.icon { width: 36px }`, under the 44 px rule). Undo/redo, List/Timeline and Copy sit in the top 30 % of the screen, out of thumb reach. |
| timeline-drag-360 | The vertical timeline is 64 px per hour, so a day is 1,536 px tall and only about 7 h is visible. Blocks are big flat slabs that carry no information. During a drag the bubble reads "04:00" while the block label still says "03:30": the display shows two different values for one thing. |
| editor-1280 | The modal covers the week (on desktop, the screen with the most room). List and timeline show the **same data twice** side by side. The timeline opens scrolled to 10:00, and one green block fills 80 % of the pane. |
| review-360 | The sheet is right, but the raw JSON is open by default and fills 70 % of it. |
| editor CSS | Viewport `@media` ignores **height**: a landscape phone (844 × 390) gets two panes with a 240 px timeline. |

**NLE's own dashboard** (archive, structure only): a horizontal week timeline with `min-w-[2000px]` in an `overflow-x-auto` strip, a sticky day-label column, and 60 px "bubbles" at `left: time/86400 %` with a framer-motion spring and `drag: "x"` (**time only**). On mobile (`innerWidth < 768`) drag is **off**: "Tap to edit" opens a 425 px dialog. So on a phone you scroll sideways through 2,000 px, tap, and fill a form; the touch feel exists only on desktop. Lessons: (a) never make the day wider than its container; (b) don't let markers be the only target, because 60 px bubbles collide wherever setpoints are under about 1 h apart; (c) adapt to the container, not `innerWidth`.

## 1. Top ideas

### 1.1 One element, four sizes: the *day strip* morphs

There is one DOM element per day, `.strip`, with time running horizontally at every size. It never turns into a vertical timeline, so the user learns one mental model. It grows through three states in place, and a fourth surface holds the controls:

```
 STRIP (glance)        TRACK (tapped)                         INSPECTOR (segment tapped)
 ┌──────────────┐      0    6    12   18  24                  ┌─────────────────────────┐
 │▒▒░░▓▓▓░░▒▒▒▒│ ──▶   ┌─────o-o-o-o──────o───o-o┐      ──▶  │ Tue · 09:00–17:30       │
 └──────────────┘      │17.5°│││  ┃  19°  ┃21.5°│ │           │  (−)   [ 19° ]   (+)    │
 12–34 px tall         └─────┴┴┴──┺━━━━━━━┹─────┴─┘           │  ═ hold + slide ═       │
 no controls           [06:00 19.5°][06:45 21.5°][09:00 19°]▶ │  Starts (−15) 09:00 (+15)│
                       + Add setpoint          Edit Tuesday › │  ‹ ›   Delete   [ Done ] │
                       64 px track, pins, chip scroller       └─────────────────────────┘
```

- **Strip → track**: tap a day row; the strip grows to 64 px (240 ms spring). Labels appear only where a segment is ≥ 38 px wide (never clipped as "9.5"); pins mark setpoints; a now-line on Today. Below it, a **chip scroller** (`role=listbox`, 44 px chips, `scroll-snap-type: x proximity`) lists "06:45 21.5°" etc. *Why:* in the mock four setpoints sit between 06:00 and 09:00, so pins overlap at any phone width. Chips are the reliable target, the track is the map; selecting either syncs the other. One open day at a time.
- **Track → inspector**: the selected segment gets a 3 px outline. The inspector's *host* varies (1.3); its *content* never does: 56 px −/+ around a 2.4 rem value tinted with the segment colour, a "hold + slide" scrub pad (24 px per 0.5 °C, 8 px dead zone, no inertia: the user's "slowly increase" bubble, details for the interaction lens), start time ±15 min, ‹ › to the neighbouring setpoint, Delete, Done.
- **Track → full day editor**: "Edit Tuesday ›", or pull the phone sheet to its top detent. The track becomes the editor's sticky header; below it a **one-open-row accordion** (1.4).

Timings: grow 240 ms critically damped spring (`linear()`), collapse 180 ms ease-out. Chips fade + slide 8 px, 20 ms stagger, max 6. Popover 180 ms, scale 0.96 → 1 from the anchor. Sheet 280 ms to its detent. `prefers-reduced-motion`: all instant.

### 1.2 Glance information architecture by **container** tier

Every tier is a `@container card (...)` query. The card already sets `container-type: inline-size` and keeps it.

| Tier (card width) | Glance shows | Default days | Day row layout |
|---|---|---|---|
| **XS < 320** (watch-ish column, narrow sidebar) | Now temp, "until 17:30, then 21.5°" | Today, Tomorrow, next 1 + "Show 4 more days" | name + range on one line, 12 px label-free strip below; no axis; short day names (Thu) |
| **S 320–519** (phone, half-width tablet column) | + "Edit week" button, axis 0/6/12/18/24 drawn once | 3 + disclosure | stacked: name + meta, 20 px strip |
| **M 520–899** (tablet, desktop column) | + axis every 3 h | all 7 | `84px │ strip │ 120px` on one line, 28 px strip, labels where they fit |
| **L ≥ 900** (desktop, kiosk landscape) | + faint hour grid across all rows | all 7 | 34 px strip; selecting opens a **side inspector column** |

Changes from v0.2: the meta column shows "next 21.5° 17:30" for Today and the min–max for other days (not the number of changes). The day list is cut to 3 rows at XS/S, which makes the card about 3.5× shorter on phones (glance-360: 316 px instead of about 1,100 px). Nothing opens by default: the "Now" line *is* the summary of today.

**7-column week grid: skip.** I tried it on paper. With time running vertically, a day needs about 300 px of height to be readable, but HA sections cards are `rows: auto` and share a column. At 1280 each column is about 170 px wide, so a 15-minute step is 3 px tall. It also breaks the strip morph, because the shape of a day changes between tiers. Seven stacked horizontal strips with one shared axis show *the same thing*, compare days better (you read down a column for "what's at 07:00 every day?"), and fit in about 420 px of height.

### 1.3 Where the inspector lives: decided by **two** signals

The in-card parts (strip, track, chips) follow the **card's width**. The inspector is an overlay in the top layer, so it follows the **viewport**, plus the card tier for the in-card side panel:

| Condition | Host | Screenshot |
|---|---|---|
| card ≥ 900 | **Side column inside the card**: `.board` is `grid-template-columns: 1fr 0` → `1fr 300px` (260 ms spring). Nothing is modal and the week stays visible. Esc or Done collapses it. | `week-1280.png` |
| card < 900 and viewport ≥ 600 × 500 | **Anchored popover** (Popover API `popover="auto"`, placed once from `getBoundingClientRect` of the selected segment, arrow at the segment centre, flipped above it if there's no room below) | `week-768.png` |
| viewport < 600 wide or < 500 tall (phones, landscape phones) | **Bottom sheet** (`<dialog>` + `showModal()`), *peek* detent about 300 px, with a light scrim (28 %) so the track above stays readable. The card scrolls so the open track sits just above the sheet's top edge. | `sheet-360.png`, `sheet-280.png` |

A narrow card on a desktop gets a popover; a phone always gets a sheet in thumb reach.

**Detents without gesture code.** The sheet is a full-height `<dialog>` whose inner scroller snaps (`scroll-snap-type: y mandatory`) to *peek* (one setpoint) and *full* (the day editor, 1.4). Dragging up is plain scrolling: native momentum and rubber-banding for 0 KB. Pulling below *peek* closes (`scrollend`, `scrollTop < 40`). Buttons ("Edit whole day", "Close") give keyboard and screen-reader users the same states.

### 1.4 The phone full-day editor: controls at the bottom, one open row

```
┌ ✕        Tuesday        ↶  ↷ ┐  ← only rare actions up top
│ [17.5°|▌|▌|▌┃   19°   ┃21.5|▌] │  ← the same track, sticky, 56 px
├───────────────────────────────┤
│ 06:00  ▬              19.5°   │  ← collapsed row: time, duration bar, temp
│ 06:45• ▬▬             21.5°   │     (• = edited)
│┌ 09:00–17:30 ────────────────┐│
││ (−)    [  19°  ]    (+)     ││  ← one row open = the inspector, in place
││ ═══ hold + slide ═══        ││
││ Starts (−15) 09:00 (+15)    ││
│└─────────────────────────────┘│
│ 17:30  ▬▬▬▬▬          21.5°   │
├───────────────────────────────┤  ─ ─ thumb zone (bottom 38 %) ─ ─
│ Tue Wed Thu Fri• Sat Sun Mon  │  ← day bar in reach, • = edited
│ [+ Add] [Copy to…] [Review 2] │
└───────────────────────────────┘
```

(`full-360.png`) About 12 visible targets instead of 40; days, Add, Copy and Review in the bottom 38 %; Close and Undo/Redo (rare) up top. **The List/Timeline toggle goes away**: the track *is* the timeline, the accordion *is* the list. The full-screen editor exists **only on phone viewports**; on M/L, "Edit week" edits the board in place (one open track) with the inspector in its popover or side column. Copy and Review open in the same host.

### 1.5 Review: show it, don't print it

Same host as everything else. Lead with **before/after strips** per changed day (changed segments outlined in `--warning-color`), then the `<ol>` diff; the would-send PUT in a **closed** `<details>`; keep the `role=status` "Nothing was sent" banner.

## 2. How to build it in this stack

- **Container queries**: name the existing container (`container: card / inline-size`). The editor dialog gets `container: sheet / size` and drops its viewport `@media` rules; only the host choice (1.3) reads the viewport, via `matchMedia('(max-width: 599px), (max-height: 499px)')`.
- **Strip morph**: one element 20→64 px (or `scaleY` on a background layer, labels fading in after 120 ms); extra row content uses the card's existing `grid-template-rows: 0fr → 1fr`. FLIP for chips/accordion: about 40 lines of WAAPI.
- **Springs**: `linear()` easing strings generated at build time by a 20-line spring solver in `build.mjs` (or hard-coded like `--spring` in the prototype). 0 KB at runtime. Support: Chrome 113, Safari 17.2 (iOS 17.2 WKWebView), Firefox 112. Fallback is `cubic-bezier(.2,.8,.2,1)` through `@supports (transition-timing-function: linear(0, 1))`. **No framer-motion and no React** (framer-motion ≥ 30 KB gzip plus React at 45 KB). If hand-written FLIP gets messy, `motion`'s `animate` (mini, about 2.5 KB gzip) is the only library I'd accept.
- **Popover**: `popover="auto"` (light-dismiss, top layer, works in shadow DOM; Chrome 114, Safari 17, Firefox 125), positioned by JS on open and `resize`. Not CSS anchor positioning yet (Safari 26 only, shaky across shadow roots).
- **Sheet detents**: existing `<dialog>`, inner `scroll-snap-type: y mandatory`, `overscroll-behavior: contain`, safe-area padding; `scrollend` (Safari 18.2+) or a 120 ms `scroll` debounce.
- **Side inspector (L)**: `grid-template-columns: 1fr 0 → 1fr 300px` with a transition (Chrome 107, Safari 16, Firefox 66). Not modal: focus moves to its heading, Esc returns it to the selected chip.
- **Accessibility**: strip stays `aria-hidden` with a text name; chips are a roving-tabindex `listbox`; the value stays `role=spinbutton`; the scrub pad is `aria-hidden` (± covers it).
- **Split**: strip/track/chips in the **card** chunk (≈ +2.5 KB gzip → ≈ 14.5/20); inspector, hosts, full editor and review in the lazy **editor** chunk (≈ +6 KB → ≈ 15/35), prefetched on the first row `pointerdown`. **No budget increase.** (Estimates, not measured.)

## 3. Risks and trade-offs

- **HA grid reflow.** In-place expansion (+120 px) pushes the cards below without animation. Keep in-card growth to the track; bigger things go to overlays (S/M) or the side column (L, grows sideways). One open day.
- **Pins overlap.** This is accepted on purpose: pins are decoration, and chips are the targets. Tapping a segment that's under 24 px wide selects the nearest chip instead of that segment.
- **Old WebViews.** iOS ≤ 17.1 lacks `linear()` (falls back) but has scroll-snap. Detents are untested on devices: manual check in the companion apps (OPEN, as in DECISION).
- **Two host signals are harder to test.** Add e2e cases: 360 px card in a 1280 viewport (popover), 1264 px card (side), 360 viewport (sheet), 844 × 390 landscape (sheet).
- **Hiding 4 of 7 days at XS/S** costs one tap for "What's on Friday?". The trade is worth it: the card is no longer two screens tall. Make it configurable (`days_visible`) for users who want a full week.

## 4. Ranked shortlist

**Must**
1. One strip element that morphs strip → track → (host) inspector, with time horizontal at every size. Drop the vertical timeline and the List/Timeline toggle.
2. A chip scroller as the reliable 44 px target under the track. Pins are visual only.
3. The inspector host follows size: a bottom sheet on phones (including landscape), an anchored popover for M or a narrow card on a big screen, an in-card side column at L ≥ 900. No modal on desktop.
4. Glance tiers by container query: keep a thin 12 px strip at XS, add an hour axis from S up, show 3 days plus a disclosure at XS/S, and use "next change" or min–max as the meta instead of the number of changes.
5. Phone full editor: one-open-row accordion, with the day bar, Add, Copy and Review in the bottom thumb zone. Every ± target ≥ 44 px (fixes the 36 px bug).

**Should**
6. Scroll-snap sheet detents (peek / full) instead of hand-written drag physics.
7. Springs as build-time `linear()` easing, with exits faster than entrances (240 / 180 ms), and prefetch of the editor chunk on row `pointerdown`.
8. Review with before/after strips and the JSON collapsed.
9. "Edit week" on M/L turns the board itself into the editor (one open track at a time).

**Skip**
- A 7-column vertical week grid (too short and narrow per day, and it breaks the morph).
- NLE-style horizontal overflow (a 2,000 px wide day) and marker-only targets.
- framer-motion or React, CSS anchor positioning, the View Transitions API across shadow roots (not reliable in WKWebView yet), and swipe between days (still banned by DECISION).
