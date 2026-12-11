# Design brief, round 5: what the ring and the pencil should do

You are one of three specialists working independently on the same brief, each through a different lens (yours is named in the message that started you). You will not see the others' work. There is no preferred answer, and "do nothing" or "remove it" are valid answers if you can argue them.

## Where things stand

The schedule card is built and live (`frontend/src/`, v0.3.1). The person tried it on their phone and said:

> "i love it"

Then:

> "i propose we do something on touch (hold, and-or tap: this could yield different experiences) of the "daily wheel" (top left corner, "20.0 inside") and maybe something (or remove the icon) on tap on the pencil (top right corner)"

What those two elements are today:

- **The ring** (top left, in the header): a 24-hour ring for today. Its segments are coloured by the scheduled temperature, a dot marks the current time, and the centre shows the room's current temperature with the word "inside". Touching it does nothing.
- **The pencil** (top right, in the header): opens a separate list editor in a dialog (`frontend/src/editor.ts`), a table-like view of the schedule. It is disabled while there are unsaved inline edits, and hidden for non-admin users. Inline editing in the card itself happens by tapping a day row, which opens it into a chart.

To see the card as it is, build and run the end-to-end harness (`cd frontend && npx pnpm install && npx pnpm run check`; screenshots land in `frontend/e2e/out/shots`), or read `frontend/e2e/harness.ts` to mount it yourself.

## Your job

Propose what touching the ring should do (tap, hold, or both, or something else), and what the pencil should do or whether it should go. Say which gesture does what and when (in which card state: week view, a day open, edits pending, read-only user, reduced motion), and how keyboard and screen-reader users get the same thing.

Then build your top proposal on top of the real card, so the person can try it.

## Facts and constraints

- Everything in `docs/card/design-v4/BRIEF.md` under "Facts about the data", "The quality bar" and "Hard constraints" still applies. Read it. In short: nothing is ever sent to the thermostat (edits end in a preview from `nle_schedule.preview_set_schedule`); feel is judged under a real finger; 60 fps; interruptible motion; HA theme variables; keyboard, screen reader, reduced motion, 44 px targets.
- Live context available to the card: room temperature, current target, HVAC action (heating or idle), whether a manual override is active, the home's time zone, and the full week schedule. Anything else you want would need a new data source; say so and what it costs.
- The thermostat must keep working if Home Assistant is down, and the integration only reads from the device today. Do not propose anything that needs writing to the device outside the existing preview flow.
- Home Assistant sets properties on every card (`layout`, `preview`, `editMode`, `isPanel`, `hass`). Don't name members of the card after them.
- Size budget: the card loaded up front must stay within the build's budget (`frontend/build.mjs`); put new weight in a lazy chunk if needed.

## What you may read

- Anything under `frontend/` and `custom_components/`.
- `docs/card/design-v4/BRIEF.md` and this brief.
- Nothing else under `docs/` (so the earlier rounds' reports don't anchor you).

## What to deliver, in `docs/card/design-v5/<your lens>/`

1. **`REPORT.md`, written by you**, under 1,500 words:
   - your lens, and what it made you notice;
   - your proposals, ranked, each as a short gesture map (element × gesture × card state → what happens);
   - why your top pick, and the directions you rejected;
   - what you measured (frame timing, gesture tests, as in the v4 brief) and the numbers;
   - risks, and what you could not verify.
2. **A working prototype** of your top pick: a self-contained `index.html` plus its built files in your folder, using the sample data in `docs/card/design-v4/sample-schedule.json`, with no network requests, so it can be published as a single page for the person to try on their phone.
3. Your card changes as a commit on your branch (they may or may not be merged); `npx pnpm run check` must pass.

Use no real names, rooms, IDs or personal details anywhere; the card title is "Heating". Commit on your own branch when done. Do not push.
