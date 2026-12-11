# Ring and pencil: a smart-home product designer's proposal

## The lens, and what it made me notice

A household glances at this card many times a week and edits the schedule maybe monthly. Four things stood out.

1. **The questions people actually ask are about today.** "Why is it cold?", "When does it warm up?", "Will it be warm when I get up?" The header answers *now* and *next*. The ring already draws the whole of today, but you can't read it: there are no times and no temperatures. That makes it the most information-dense element on the card, and also the one you can't use.
2. **Read-only household members can touch nothing.** Non-admin users get no pencil, no bar, and day rows that don't open. For a partner or a teenager, the card is a picture. Whatever the ring does has to be read-only, because then it is the one thing that works for *everyone*.
3. **Home Assistant has trained a gesture vocabulary.** On tiles and entity cards, *tap* does the obvious thing and *hold* (≈500 ms) opens **more-info**: the entity's history graph and its own controls. People who live in HA try a hold on anything that shows a live temperature. "20.4° inside" is the climate entity's `current_temperature`, so a hold there should feel like a hold anywhere else in HA.
4. **The pencil is in the wrong place, and it says the wrong thing.** In HA a pencil in a header reads as "edit this dashboard/card", which it isn't. Inline editing (tap a day) is now the main path, so the header pencil is a second door to the same room. It's also disabled during pending edits with only a hover tooltip, invisible on a phone. The list editor is still worth keeping for keyboard users, screen-reader users and bulk work (copying a day), but it is a power tool and does not belong in the most prominent corner.

## Proposals, ranked

### 1. "Today" on tap, thermostat details on hold, pencil moved to the bar (built)

| Element | Gesture | Card state | What happens |
|---|---|---|---|
| Ring | tap / click / Enter / Space | week view, day open, edits pending, read-only | The ring **blooms** into a *Today* panel: a large labelled ring (00/06/12/18), today's periods as a list (`09:45–17:45 · 19.5°`), the running one marked **now** and past ones dimmed, plus "Tomorrow: 18.0° from 02:00". Tap the big ring, ×, outside, or press Escape to close. |
| Ring | hold ≥ 500 ms | any, with `climate_entity` set | Fires HA's `hass-more-info` for the climate entity (history and the thermostat's own controls). Does not also open Today. The ring sinks slightly while pressed, and Android gets a short haptic. |
| Ring | hold | no `climate_entity` | Same as tap. |
| Ring | vertical drag starting on it | any | The page scrolls; nothing opens (`touch-action: manipulation`; movement past 8 px cancels the hold). |
| Today → **Edit today** | tap | admin only | Closes Today and opens today's day in the inline chart (also from another open day). |
| Today → **Thermostat** | tap | `climate_entity` set | Same as a hold. This is the discoverable, keyboard-reachable path to more-info. |
| Today, while open | data | override active | A note: "Manual override: holding 23.0°. The schedule says 19.5° now." |
| Today, while open | data | unsent edits to today | The list shows the **stored** schedule (what the thermostat will really do), with a note saying unsent edits aren't shown. |
| Pencil | — | — | **Removed from the header.** |
| **List** (bottom bar) | tap | admin, no pending edits | Opens the existing list editor (with today/the open day, as before). It is *hidden*, not disabled, while inline edits are pending, so there's no dead control. |

Reduced motion: Today crossfades in place, with no grow and no circular reveal, and the press shows as a dim instead of a scale. Screen readers: the ring is a real `<button>` labelled "Today's schedule" with `aria-expanded`. Opening announces "Today, Tuesday" and moves focus to the panel heading. Each list row has a spoken label ("09:45 to 17:45, 19.5°, now"). Escape, or tabbing out of the panel, closes it and returns focus to the ring.

### 2. Tap = more-info, hold = Today

The literal HA convention. It's second because the primary tap would leave the card for a dialog with live thermostat controls, and the new view would hide behind an undiscoverable hold.

### 3. Scrub the ring

Hold and slide around the ring; a hand reads "18:30 · 21°". Delightful, but on a 92 px ring in a scrolling header it fights page scroll and needs its own feel tuning, and the labelled list answers the same question. A good later addition *inside* the bloomed ring.

### Rejected

- **Tap = jump to today's chart:** duplicates today's highlighted row below; nothing for read-only users.
- **Pencil as an "edit mode" toggle:** tapping a day already is edit mode.
- **Delete the list editor:** it's the most accessible editing path and the only one with copy-day. Demote it.
- **"+1° for an hour" on the ring:** wanted, but it writes to the device outside the preview flow.

## Why the top pick

It turns the card's most-looked-at element into the answer to the most-asked question, for every member of the household. It costs no new data: it uses the week schedule, the time zone, the room temperature, the target and the override state, all of which the card already has. It follows HA's tap/hold expectations without making the primary tap leave the card. And the pencil's corner becomes the panel's close button, so the header ends up calmer.

Motion uses the card's spring engine: the big ring starts exactly over the small one (FLIP) and grows while the panel is revealed in a circle around it; rows then arrive top to bottom. A tap mid-flight reverses from where it is, keeping velocity.

## What I measured

In `frontend/e2e/run.mjs`, run by `npx pnpm run check`: **34/34 pass** (23 existing, pencil ones moved to List; 11 new).

- **Frames, 4× CPU throttle (Chromium); open, reverse at 140 ms, reopen at 260 ms:** 36–37 moving frames, p95 **17.0 ms**, max **17–18 ms**, **0** over 20 ms.
- **Interruptibility:** largest frame-to-frame change in progress velocity **0.076–0.108** of full travel, including both reversals; a retarget allows ≈ k·dt² ≈ 0.094, a snap would be ≥ 0.3 (bound 0.15).
- **Hold:** nothing fires at 300 ms; more-info fires once by 650 ms with `{entityId: "climate.…"}`, and Today stays closed. A press that slides 40 px never fires.
- **Touch scroll from the ring** (CDP touch, 72 px up): page scrolled; nothing opened.
- **Keyboard:** Enter opens Today and focuses the heading; Tab reaches "Edit today"; Escape closes and returns focus to the ring.
- **Layout:** 280/360/1280 px, panel and rows inside the card, no horizontal scroll; light and dark.
- **Read-only user:** the ring opens Today, with no "Edit today" and with "Thermostat" present.
- **Prototype** in Playwright **Chromium and WebKit** at 390 px with touch: Today opens, hold opens the more-info stand-in, no errors, **no requests off-origin**.
- **Size:** up-front 20,470 / 20,480 B gzip (was ≈ 20,130). Today is a lazy **4.1 KB** chunk (counted in the lazy budget), preloaded when idle and on first press.

## Risks, and what I could not verify

- **Up-front budget: ~10 bytes left.** Today's CSS and its tap/hold logic live in the lazy chunk (the entry only forwards events). The next card change needs budget or trimming.
- **No real finger, no iOS Simulator.** Synthetic input only. On iOS a 500 ms hold might still raise selection or a callout in some WebViews (`-webkit-user-select: none` is set); check in the companion app.
- **First tap on a very slow connection** waits for the 4 KB chunk; it isn't lost, just late.
- **more-info is HA's dialog.** It holds the thermostat's own controls (writing through the vendor integration; the card only asks HA to open it). If the person wants no path to anything that writes, drop the hold and "Thermostat"; the rest stands.
- **The header shows unsent edits.** The small ring and "until … · then …" come from the working copy, so mid-edit they describe a schedule the thermostat doesn't have. Today shows the stored schedule and says so; aligning the header is a follow-up I didn't make.
- **Override end time** isn't exposed by the integration, so Today doesn't claim one.

## Files

Card: `frontend/src/today.ts` (new, lazy), `card.ts`, `styles.ts`, `ui.ts`, `build.mjs`, `e2e/run.mjs`. Prototype: `index.html`, `dist/`, `src/demo.ts`, `build.mjs` here (rebuild: `cd frontend && node build.mjs && node ../docs/card/design-v5/product/build.mjs`); sample data from `design-v4/sample-schedule.json`, toggles for admin, override, dark.
