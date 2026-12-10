# Design v2, visual lens: make it pretty, keep it native

Lens: polish (colour, type, depth, icons, micro-detail) inside Home Assistant's design language. Motion systems and drag physics belong to other reports; motion appears here only where it is part of the look.

Prototype: `prototypes/visual/index.html` (static, fictional data, `?theme=dark` for dark). Screenshots, taken with Playwright at 2x: `prototypes/visual/shots/visual-{light,dark}-{360,1280}.png`. Every token reads an HA theme variable first (`--primary-color`, `--card-background-color`, `--divider-color`, `--ha-card-border-radius`, ...); the mock's `:root` block only stands in for an HA theme.

## 0. What looks cheap today, and why

1. **A rainbow colour scale.** `tempColor()` sweeps HSL hue 215 → 10 through cyan, green and yellow.
   - Hue order isn't perceptual order: 21.5° (yellow, L≈90%) reads hotter than 22°.
   - Green covers most of the card (19–20.5°), and in HA green means "on / OK".
   - For deuteranopes, 19.5° green and 22° amber collapse into one olive.
   - HSL lightness steps are uneven, so some half-degrees are invisible.
2. **Flat pastels with a white hairline.** In dark theme the same pastels glow at full brightness on a #1c1c1c card: the loudest thing on the dashboard. Label text is hard-coded `#1d1d1f` in both themes.
3. **No hero hierarchy.** "19.5°" (28 px/600) shares a baseline and colour with "until 17:45, then 22°". HA's big numbers (thermostat, sensor) use weight 400; 600 looks foreign.
4. **Emoji and glyphs as icons.** The bin is the OS emoji (a skeuomorphic trash can on iOS), ✋ marks override, and ✕ ‹ › ＋ "–" do the rest. They vary by platform, ignore `currentColor` and sit off the baseline.
5. **Button soup in the editor.** Each row is `– 03:30 + – 19° + 🗑`: five equal-weight targets, and the destructive one sits next to a "+".
6. **Outlined pills everywhere** ("Edit", "Edit today", List/Timeline, "Copy…", undo/redo). HA 2025+ uses icon buttons for card actions, tonal or plain buttons for secondary actions, and one filled primary.
7. **The review sheet gets its semantics wrong.** "Nothing was sent" sits in a success-green box. The diff is a plain `<ol>`, and a JSON wall fills 60% of the sheet.
8. **Small things.**
   - The black now-line cuts a label in half.
   - There is no time axis.
   - "8 changes · 18–22.5°" spends prime space on little information.
   - The expanded day tints like a selection.
   - Editor day chips are solid primary blobs.

Keep: the ribbon-per-day concept, `tabular-nums`, the `0fr → 1fr` expand, container queries, the 44 px discipline and the theme-variables-first approach.

## 1. Top ideas, concrete

### 1.1 A perceptual, theme-aware, colour-blind-safe ramp (must)

Five OKLCH anchors, **interpolated in OKLab**, so the cool-to-warm path runs through a near-neutral and never through green:

| °C | light (L C h) | dark (L C h) |
|---|---|---|
| 16 | .80 .095 248 | .50 .110 252 |
| 18.5 | .86 .060 228 | .52 .075 232 |
| 20 | .91 .030 95 (sand) | .47 .022 250 (slate) |
| 21.5 | .85 .105 72 | .55 .110 62 |
| 23.5 | .76 .150 40 | .52 .150 32 |

- **Blue ↔ orange** is the one diverging axis that survives protanopia and deuteranopia. The neutral middle keeps the common comfort band calm.
- **Light theme:** light fills with `#17181a` labels (contrast ≥ 8:1).
- **Dark theme:** the same hues at L ≈ .5 with white labels (≥ 5:1), so the fills sit *in* the card.
- **Colour is never the only channel.** Segment labels always carry the number, and the editor rows add a length bar.
- In the real build, compute sRGB hex in JS (OKLab → linear → gamma, about 25 lines, ~0.5 KB) and pick light or dark from `hass.themes.darkMode`. That avoids depending on CSS `oklab()` in old WebViews; the mock uses `oklab()` for brevity.

### 1.2 The hero: one number, one sentence, one live bar (must)

```
 (clock) Heating schedule                          (pencil)
 19.5 °C   until 17:45
           then (● 22°)
 09:45 ━━━━━━━━━━━━━━━━━━━━──────────────── in 3 h 40 min
 (i) Manual override: 21° now, schedule says 19.5°
```

- **Number:** 56 px (52 below 520 px container width), weight 400, −0.02em, tabular. The decimal is 32 px and "°C" 22 px muted, top-aligned, in the HA thermostat proportion.
- **Forecast:** 14 px muted, with key values in primary text at 500. The next temperature is a chip with a ramp dot.
- **Progress bar:** 6 px, filled with `linear-gradient(now → next colour)`. It's the one honest gradient, because it means "heading towards".
  - The width updates on the existing 60 s tick (`transition: width 600ms`).
  - A white shimmer passes every 4 s (transform only).
  - `role="progressbar"` with `aria-valuetext="3 hours 40 minutes until 22°"`.
- **Ambient glow:** two radial gradients on `::before`, the current colour at 34% top-left and the next at 18% top-right.
  - The background position drifts over 24 s, barely perceptible: the card is warm when it's warm.
  - Opacity .75 in dark.
  - Paused offscreen through an IntersectionObserver.
- **Override:** a tonal `--warning-color` 14% strip with `mdi:information-outline`, replacing ✋.

### 1.3 Rolling digits (should)

When the current setpoint changes, each digit rolls like an odometer settling.
- Mechanics: a 1em `overflow:hidden` window over a 0–9 column, `translateY(-n em)`, **520 ms, `cubic-bezier(.34,1.36,.64,1)`**, staggered 40 ms from right to left.
- Cost: about 30 lines of Lit, ~0.5 KB, no dependency.
- Accessibility: the visual is `aria-hidden` and an `.sr-only` sibling says "19.5 degrees". Reduced motion swaps instantly.
- In the mock, click the big number to see it.

### 1.4 The ribbon: rounded steps, honest edges, an instant "now" (must)

- **Hard steps, no gradients between setpoints.** The thermostat jumps; a blend draws a ramp that doesn't exist and blurs when the change happens.
- **Segments as separate pills:** a 2 px card-colour gap, 3 px inner radius, 8 px at the ends, 28 px tall. Labels are 11.5/500, shown only when the measured width ≥ text + 12 px. The gap works identically in dark, unlike the white hairline.
- **Today:**
  - past segments `saturate(.35)` at 55% opacity;
  - the current segment gets a 1.5 px card halo plus a 3 px ring in its own colour, with its label right-aligned so the marker never cuts it;
  - the now-marker is a 2 px primary-text line with an 8 px cap dot, both with card-colour halos, and the cap pings softly (scale 1 → 2.6, fading out, every 3 s).
- **Axis:** `00 06 12 18 24` ticks at 11 px muted above the first ribbon. It costs 16 px and makes the ribbons readable as time.
- **Row meta:** just the range plus an `mdi:chevron-right` that rotates 90° in 240 ms.
- **Expanded day:** no row tint. Setpoints become chips (time plus a ramp-coloured pill), with past ones at 50%. "Edit today" is a tonal button.

### 1.5 Editor rows: calm until touched (must)

```
 05:45   ━━━━━━━━━━━━━━━━━━━━──────   22.5°  ›
┌────────────────────────────────────────────┐
│ 07:45 ●  ━━━━━━━━━━━━━━━━━━━━━━──  23°   ⌄ │   ● = edited
│ [ − ]            07:45            [ + ]    │   56 px stepper, 48 px keys
│ [ − ]            23.0°            [ + ]    │   tinted by the new temperature
│                was 22.5°                   │
│ (bin) Remove                         Done  │
└────────────────────────────────────────────┘
```

- **Collapsed row (52 px):** a time at 15/500, a temperature bar (8 px, length (t−16)/8, ramp colour: the colour-free channel), the value and a chevron.
- **Expanded row:** a fg-4% well with radius 14. The steppers carry a muted "was …", so every edit shows its own diff.
- **Remove** is plain, in `--error-color` with `mdi:delete-outline`, at the far side from Done.
- **Day strip:** each chip has a 4 px mini-ribbon of its day. The selected chip is tonal (primary 12%), not solid. Edited days get a 6 px warning dot.
- **Header:** 40 px muted icon buttons (undo, redo, content-copy, close).
- **Sticky footer:** tonal "+ Add", plain "Discard", and a filled **"Review (3)"** with a count badge.

### 1.6 Review sheet: a diff readable in two seconds (must)

- **Title:** "Review changes · 3 on Tuesday", with a 36×4 grabber on phones.
- **Notice:** **info**-tinted (`--info-color` 10%) with `mdi:eye-outline`, because nothing happened, so it isn't a success.
- **Diff list** (bordered, radius 14, hairlines between rows). Each row has:
  - a 28 px kind tile: pencil for changed, clock-outline for moved, plus for added (accent);
  - the time and day;
  - **the old pill struck through at 55% → arrow → the new pill.** The ramp colours show "it got warmer".
- "Every other entry is byte-identical" becomes a 12 px muted line.
- **JSON** moves into a collapsed `<details>` whose summary shows `PUT · 7.4 kB · sha256 3f9a…` in `--code-font-family`.

### 1.7 Elevation, glass, shape (mostly "don't")

- **Card:** a plain `ha-card` with the theme's border and no added shadow. HA's default is flat, and a shadow would make this the one floating card.
- **Sheets:** one shadow (`0 12px 40px /.18`), a 20 px top radius on phones, a 45% scrim and **no blur on the scrim**. Blur costs frames on Android WebView and kiosk tablets, and HA's own dialogs don't blur.
- **Glass:** only the editor's sticky footer, where content scrolls under it (blur 12, 80% card colour), with an opaque fallback.
- **Radii:** the card uses the theme value (12), wells 14–16, controls are pills, segments 3/8. Inner radii stay smaller than outer ones.

### 1.8 Icons (must)

Use **`<ha-svg-icon .path=${mdiX}>` with tree-shaken `@mdi/js`**, not `<ha-icon icon="mdi:x">`.
- `ha-svg-icon` is a core element that renders synchronously, while `ha-icon` resolves names through an async icon database and can flash empty on a cold load.
- The roughly 14 paths used here come to about **1.2 KB gzip**, split between the card (3) and the editor.
- A 6-line inline-`<svg>` fallback covers the case where `ha-svg-icon` isn't defined (the e2e harness).
- Sizes: 20 px in 40 px buttons (44 px hit area via `::before`), 18 px inline, always `currentColor`.

### 1.9 Buttons, press, haptics (should)

- **Variants:** filled (one per surface), tonal (primary 12%), plain and muted icon. Height 40, pill, 14/500.
- **Press:**
  - buttons and chips: `scale(.96)` with a 160 ms spring;
  - stepper keys: `scale(.9)`;
  - full-width rows: **`<ha-ripple>`** (as on tile cards), with a background-flash fallback. Scaling a 360 px row looks like a glitch.
- **Haptics:** fire HA's `haptic` event (`light` on stepper ticks, `selection` on day change). The companion apps make it native: the cheapest "feels native" win available.
- **Hold-to-repeat** on stepper keys: 400 ms delay, then 120 ms, accelerating to 60 ms.

### 1.10 Type scale (must)

Use `--ha-font-family-body` at weights 400 and 500 only:

| use | size / weight |
|---|---|
| hero number | 56 / 400 |
| dialog titles | 18–20 / 500 |
| rows | 14–15 / 500 |
| secondary | 13–14 muted |
| axis, labels, meta | 11–12 |

Spacing runs on a 4 px base, 16 px card padding and 12 px column gaps.

## 2. Building it in this stack

| piece | where | gzip |
|---|---|---|
| ramp (hex output) | `shared.ts` | ~0.5 KB |
| tokens (`--nle-tonal/hover/press/well/spring`) + button variants | `baseStyles` | ~0.4 KB |
| hero, ribbon, axis, now-marker | `card.ts` | ~1 KB |
| `rollingNumber()` | `shared.ts` | ~0.5 KB |
| mdi paths + fallback | card / editor | ~1.2 KB |
| editor rows, steppers, mini-ribbons, footer, review diff | `editor.ts` | ~2.5 KB |

- **Totals:** card ≈ 12 → 15 KB (budget 20), editor ≈ 9 → 13 KB (budget 35).
- **No new runtime dependency.**
- **Theme changes:** add `themes.darkMode` to the `hass` setter's `changed` check so the ramp re-renders when the theme flips.
- **Animation:** transform and opacity only. Reduced motion keeps the existing kill-switch and doesn't render the glow, shimmer or ping at all.

## 3. Risks and trade-offs

- **Dull middle:** 19–20.5° goes sand or slate. That's deliberate (calm is the default state). If it reads lifeless, raise the mid chroma to .045, but never route the path through green.
- **Tinted custom themes:** the ramp won't harmonise perfectly with them. That's accepted, like HA's own energy and history colours.
- **Glow through translucent `ha-card` themes:** cap it at 34%, and add an option only if someone asks.
- **Ambient animation on kiosks:** it is compositor-only but stops the GPU idling. Pause it offscreen and when `document.hidden`.
- **Collapsed rows add a tap before editing.** That's offset by the safer, bigger steppers and the drag path; the interaction reports should confirm.

## 4. From the NLE archive (visual only)

Their app (React, Tailwind, Framer Motion) gets several things right that are worth keeping:
- a blue/cyan/orange/red temperature family (no green);
- a radial glow behind hero values;
- springy press feedback;
- gradient progress.

Skip: gradient-clipped headline text, hover-scale on large cards (meaningless on touch), and Tailwind 500-level saturation, which is too loud inside HA and weak with white text at small sizes.

## 5. Ranked shortlist

**Must**
1. The OKLab blue → neutral → coral ramp, theme-aware, no green.
2. mdi icons through `ha-svg-icon` + `@mdi/js`, with every emoji and glyph removed.
3. Hero hierarchy: a 56/400 number, a muted forecast and a live gradient progress bar.
4. Ribbon: 2 px gaps, rounded ends, dimmed past, ringed current segment, haloed now-marker, 00–24 axis.
5. Review: an info notice, an old → new pill diff and collapsed JSON.
6. Editor rows that collapse to time / bar / value and expand into 56 px steppers, with Remove isolated.
7. A filled / tonal / plain / icon button system and a 400/500 type scale.

**Should**
8. Rolling digits.
9. The ambient glow and now-marker ping, paused offscreen.
10. `ha-ripple` on rows, spring press on chips and keys, `haptic` events.
11. Editor day-strip mini-ribbons.

**Skip**
- Gradients between setpoints.
- Blur on cards or the scrim.
- Custom card shadows.
- Gradient text.
- Hover-scale on large surfaces.
- Counting-number tweens (rolling digits are clearer).
