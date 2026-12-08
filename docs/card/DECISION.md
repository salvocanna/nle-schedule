# Schedule card: decision record (2026-12-08)

Inputs:
- three proposals (`proposals/A`, `B`, `C`);
- three independent reviews (`reviews/`): accessibility/touch, performance, product/HA fit. Each scored the proposals and was free to mix them.

| Review | A ribbon + day editor | B zoomable curve | C agenda + panel |
|---|---|---|---|
| Accessibility/touch (/30) | 22 | 10 | 27 |
| Performance (/35) | 25 | 15 | 31 |
| Product/HA fit (/35) | 26 | 15 | 23 |

No proposal won as-is. All three reviewers recommended the same shape: **C's glance card + A's editor inside the card + almost nothing of B**.

## What sticks

| Decision | From | Why (reviewer) |
|---|---|---|
| **Edits are sent as ops plus `base_sha256`, and Python applies them to a fresh raw GET** | product review (critical gap); also found independently while building | Sending a whole schedule from JS breaks byte-identity: `18.0`→`18`, and integer-like keys are re-ordered by JS objects. Ops keep untouched entries as the exact objects the API returned. `base_sha256` detects a dial edit since the card loaded (`stale: true`). |
| Glance card: "Now" line (scheduled temp, until, next), override badge as text, then one row per day starting today | C + A's header | Text first, works at 280 px, colour is never the only signal (a11y). Cheap DOM (perf). |
| Each day row gets a colour **ribbon** of flex `div`s, `aria-hidden`, with a text summary as the row's accessible name; the ribbon is hidden under 320 px card width | A, as moderated by perf + a11y | The user asked to *see* the upcoming schedule. A ribbon is the densest glance. Using divs (not SVG) is cheapest. The text summary keeps it accessible. |
| Tap a row → it expands to the list of that day's setpoints | C | Disclosure in place; a native `button[aria-expanded]`. |
| Editor = native `<dialog>` in the card: full-screen under 600 px, centred (max 720 px) above | A + a11y | `showModal()` gives the top layer, inert background, Escape and focus handling for free. No dependency on HA's internal `ha-dialog`. Edits stay "in the card" as asked (product). |
| Editor default view = **list** (time spinbutton, temp − value +, delete); optional **timeline** view (vertical, 64 px/h) with drag handles as an extra; at ≥ 768 px the two sit side by side | A (list promoted by a11y) | The list works at every width and with a keyboard. The timeline gives the touch/visual editing the user asked for. Drag is never the only way to make an edit. |
| Timeline drag: 44 px hit strip, `touch-action: none` on handles and `pan-y` on the body, `overscroll-behavior: contain`; drag disabled where neighbours are under 45 min apart | a11y + perf | Avoids scroll-vs-drag conflicts and fat-finger hits in 60-min clusters. |
| During a drag: the handle moves by `transform` only, nothing is read from layout, and the model commits on pointerup | perf | ≤ 4 ms JS per frame at 4× CPU throttle. |
| Time and temperature are `role=spinbutton` (15 min / 0.5 °C, `aria-valuetext`) with visible ± buttons | a11y | Values are discrete and exact. A slider gives about 2 px per 0.5 °C at 280 px. |
| Day navigation: Prev/Next buttons + a chip row; **no swipe** | a11y | Swipe collides with iOS edge-back and the HA app drawer. |
| Visible "+ Add setpoint" button; **no long-press** | a11y | Discoverable; no iOS callout conflict. |
| Copy day → other days; undo/redo; discard | A | All three reviews kept these. |
| Review dialog: plain-sentence diff (`<ol>`), would-send PUT in `<details>`, a "Nothing was sent" `role=status` banner, a stale warning | A/C + a11y | It's the phase deliverable: show and log the request, don't send it. |
| The integration logs one INFO line per preview: path, sha256, byte count and the human diff, never the key. The full body is in the service response and the card. | product | Visibility without noise. Set `custom_components.nle_schedule: info` to see it. |
| Re-render only when the watched entity state objects change; parse only when the schedule hash changes | perf | `hass` is pushed on every state change in the house. |
| Editor code is lazily loaded (a separate chunk) | perf | The card script loads on every HA page. Budgets: card ≤ 20 KB gzip, editor ≤ 35 KB gzip. |
| Motion 150–250 ms (row expand, dialog/sheet in, FLIP when list rows move), all instant under `prefers-reduced-motion`; no infinite pulse | A + a11y + perf | WCAG 2.2.2; no `height` animation (perf); we animate `grid-template-rows` / transform. |
| Card registered by the integration (static path + `add_extra_js_url`, with a version query for cache busting), listed in `window.customCards`, with `getGridOptions` for the sections view | product | One install, no YAML. |
| The schedule sensor exposes `config_entry_id`, and the card passes it | product | Supports more than one thermostat. |
| Non-admin users see the card without any edit controls | product | Heating is shared. Edits are previews only for now, but the behaviour is settled ahead of writes. |
| Only native elements styled with HA theme variables; no `ha-*` internals | all three | Internal components break on HA upgrades. |
| `touched_tzo` = HA's current UTC offset, not NLE's hard-coded −25200 | product open question; decided here | NLE's constant is a bug. The device's own entries carry local offsets (0 / 3600). |
| `touched_by` = 1 (as NLE's editor writes) | NLE editor notes | Meaning still unverified (OPEN_QUESTIONS). |

## What doesn't stick
- **B entirely**: pinch/zoom editing (WCAG 2.5.1/2.5.7, iOS webview gesture risk), inertia and morphing, the room-temperature history overlay (a `history/stream` subscription is costly). Its "ghost of original" overlay in review was liked but is **deferred**.
- **A's 2D step-chart editor** (diagonal slips, a third layout, 32 px/h is too tight).
- **C's separate panel** (a second surface; admin gating is solved in the card).
- Swipe between days, long-press to add, wheel/slider inputs, the indefinite "next change" pulse.
- **Deferred** (perf liked it; scope): C's 7-column desktop week grid at ≥ 900 px. Today, desktop shows list + timeline side by side.

## Open after this phase
- Q1 precision (OPEN_QUESTIONS): the editor snaps to 0.5 °C, provisionally.
- Writes: not in this phase. The service still has no write path.
- Manual checks with VoiceOver and TalkBack, and in the HA companion app's webview (not automatable here).
