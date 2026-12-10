# Design v2: synthesis and verdict

Four independent specialist reports, written from the same [BRIEF](BRIEF.md):
[motion](motion.md), [touch](touch.md), [layout](layout.md), [visual](visual.md).
Each has a prototype and screenshots under `prototypes/<lens>/`.

Status: research only. No card code has changed yet. Edits stay preview-only (nothing is sent to the thermostat).

## The NLE reference, corrected

The NLE dashboard has two different controls:

- **Schedule timeline:** 24 px bubbles on horizontal day rows. They drag only sideways (time), whole degrees only, snap on release, no undo. Below a 768 px viewport (`window.innerWidth < 768`) drag is switched off and tapping opens a form.
- **Thermostat dial:** fully touch-capable, and the source of the "slow, not oversensitive" feel.
  - **Ring drag:** relative to where the finger landed, so the value never jumps. One full turn covers the whole range, about 18 px per 0.5 °C on the 280 px dial, with a light haptic per step and `touch-action: none`.
  - **Hold-to-repeat ±:** one 0.5 °C step every 200 ms, then every 100 ms after 1 s.
  - **Glow:** a "breathing" Framer Motion glow sits behind the dial.

The layout and touch reports said that NLE had no touch drag on phones. That is true of the schedule only, not of the dial.

## Verdict

### Adopt

- **Motion:**
  - A hand-written spring + FLIP module (about 1.7 KB gzip, interruptible, keeps velocity). No Motion library (`animate` is 30 KB), no React (128 KB), no View Transitions (they ignore names inside shadow roots and can't be interrupted).
  - The tapped day row grows into the editor through a container transform. Closing shrinks it into the current day.
  - Four springs only. FLIP for row add, delete and reorder. Odometer digits. Day switches slide in the direction of travel. Reduced-motion fallbacks.
  - Prefetch the editor chunk on idle or on pointerdown.
- **Visual:**
  - A blue → sand → coral ramp with no green, colour-blind safe, with dark-theme variants.
  - mdi icons via `ha-svg-icon` instead of emoji.
  - A hero with a large temperature and a progress bar to the next change.
  - Hard-step pill segments with a 00–24 axis and a now-marker.
  - Calmer editor rows. Review shows old → new values, with the JSON collapsed by default.
- **Layout:**
  - Container queries in four tiers (<320 / 320–519 / 520–899 / 900+ px).
  - A thin strip survives even at 280 px. Narrow cards show 3 days plus "Show more".
  - Bottom sheet on phones, side column or popover on wide cards, never a modal on desktop.
  - Controls in thumb reach. Every target is at least 44 px.
- **Touch:**
  - Hold for 350 ms to lift a bubble. The first 10 px lock the axis: sideways is temperature, vertical is time.
  - 18 px per 0.5 °C, with hysteresis so a resting finger doesn't flicker.
  - A value pill 72 px above the finger, with a ghost of the old value. Dragging far off-axis or pressing Escape cancels.
  - Haptics through HA's `haptic` event. One gesture is one undo entry.
  - Hidden range inputs for keyboard and screen readers.
- **From the NLE dial:** hold-to-repeat ± (200 ms, then 100 ms after 1 s) and drag relative to the touch point.

### Reject or change

1. **Horizontal time everywhere (layout):** keep horizontal strips for reading, but edit on phones with the vertical day timeline from the touch report (16 px per 15 min instead of about 3–4 px). On wide cards, show both side by side.
2. **Speed gain up to 2.5× (touch):** drop it. The useful range is about 20 steps (360 px), so steps stay fixed and predictable.
3. **Immediate sideways drag on touch (touch):** require the hold on touch, so a brush while scrolling can't edit anything. A mouse may still drag straight away after 3 px.
4. **Constantly animated hero glow (visual):** skip it, because it costs battery on kiosks. Animate only when something changes.
5. **7-column week grid (layout):** defer it as a later desktop extra.

## Cost and open risks

- **Size estimate:** the card goes from about 12 to 16 KB gzip (budget 20) and the editor from about 9 to 18 KB (budget 35). No new runtime dependencies.
- **Needs a real device:** scroll-blocking after a long-press is verified only in Chromium. It still needs a test on an iPhone in the HA companion app and on an Android kiosk.
- **Untested layout:** setpoints closer than 44 px need a "nudge plus leader line" layout, which no prototype has yet.
- **Known pitfall:** pointer capture must go on the bubble element itself; capture on a child cancels every drag.

## Next

Build as v0.3.0 on approval.
