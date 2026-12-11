# Design brief, round 6: the daily ring

You are one of four specialists working independently on the same brief, each through a different lens (yours is named in the message that started you). You will not see the others' work. There is no preferred answer.

## Where things stand

The schedule card is built (`frontend/src/`). In the header, top left, there is a **daily ring**: a 24-hour ring for today. Its segments are coloured by the scheduled temperature, a dot marks the current time, and the centre shows the room's current temperature with the word "inside".

The person has chosen the latest version of the card, the one in this branch, and thinks the ring has a lot of potential. Nobody has settled what that potential is.

What touching the ring does in this version: a tap moves the view toward "now"; holding it and sliding round looks through today. Read `frontend/src/` for the details. None of this is settled: keeping, changing or replacing any of it is open.

To see the card as it is, build and run the end-to-end harness (`cd frontend && npx pnpm install && npx pnpm run check`; screenshots land in `frontend/e2e/out/shots`), or read `frontend/e2e/harness.ts` to mount it yourself.

## Your job

Through your lens, work out what the ring could be: what it could show, what it could let the person do, and how they would reach that (which gesture, in which card state, and the keyboard and screen-reader equivalent). Think wide first, then choose.

Then build your top proposal on top of the real card, so the person can try it on their phone.

## Facts and constraints

- Everything in `docs/card/design-v4/BRIEF.md` under "Facts about the data", "The quality bar" and "Hard constraints" still applies. Read it. In short: feel is judged under a real finger; 60 fps; interruptible motion; HA theme variables; keyboard, screen reader, reduced motion, 44 px targets.
- **The card never writes to the thermostat.** Anything in your prototype that would change the device ends in a preview from `nle_schedule.preview_set_schedule`, or in a clearly labelled mock. You may still propose things that would one day need writing to the device, or new data; mark them as such and say what they would need.
- The thermostat must keep working if Home Assistant is down.
- Live context available to the card today: room temperature, current target, HVAC action (heating or idle), whether a manual override is active, the home's time zone, and the full week schedule. Past schedule changes and activity are available through Home Assistant (see the sensors, calendar and timeline in `custom_components/`). Anything else would need a new data source; say so and what it costs.
- Home Assistant sets properties on every card (`layout`, `preview`, `editMode`, `isPanel`, `hass`). Don't name members of the card after them.
- Size budget: the card loaded up front is almost at the build's budget (`frontend/build.mjs`). Put new weight in lazy chunks. If you believe the budget should rise, say by how much and why; don't raise it yourself.

## What you may read

- Anything under `frontend/` and `custom_components/`.
- `docs/card/design-v4/BRIEF.md`, `docs/card/design-v4/sample-schedule.json` and this brief.
- Nothing else under `docs/`, so earlier rounds don't anchor you.

## What to deliver, in `docs/card/design-v6/<your lens>/`

1. **`REPORT.md`, written by you**, under 1,500 words:
   - your lens, and what it made you notice about the ring;
   - the range of directions you considered, then your proposals ranked, each with a short gesture map (gesture × card state → what happens);
   - why your top pick, and what you rejected;
   - what you measured (frame timing, gesture tests, sizes) and the numbers;
   - risks, and what you could not verify.
2. **A working prototype** of your top pick: a self-contained `index.html` plus its built files in your folder, using the sample data, with no network requests, so it can be published as a single page and tried on a phone.
3. Your card changes as a commit on your branch (they may or may not be merged); `npx pnpm run check` must pass.

Use no real names, rooms, IDs or personal details anywhere; the card title is "Heating". Commit on your own branch when done. Do not push.
