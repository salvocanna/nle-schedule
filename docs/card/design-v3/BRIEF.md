# Open design brief: seeing and changing a weekly heating schedule

You are one of several designers working independently on the same brief. You will not see the others' work and they will not see yours. There is no preferred answer. Explore the whole space and follow your own judgement.

## The person and what they asked for

They have a smart thermostat with a weekly heating schedule. They want to see the schedule and change it from their Home Assistant dashboard on a phone, a tablet or a desktop. A plain, working version already exists. You are deliberately not shown it, so that it doesn't anchor you. Their words about it, lightly trimmed:

> "Functional, and it works very well. But I reckon it misses some touch of design. There is no transition, no animation. Something like Framer Motion, perfectly nicely integrated, would be really nice."
>
> "[The thermostat vendor's web dashboard] gives an idea of how touch could be nicely integrated: bubbles or markers which, once touched and kept down while slowly sliding, are not oversensitive, and let me slowly increase and decrease temperature for any given time window. [That reference] supports touch events but doesn't fit on a mobile view in a way that is comfortable. I'm not asking for something that looks like that. I'm asking for something better."
>
> "Something that fits responsively, whatever the resolution available in the moment. A UI so smooth that it looks like what Adobe Flash was in 2010, which was revolutionary: click on something, it spawns something else, it becomes bigger as you need it bigger and smaller as you don't need it any more."
>
> "As things are right now, it's very functional, though it's not very pretty."

## Facts about the data

- A schedule covers 7 days. Day `"0"` is Monday.
- Each day is a set of setpoints. A setpoint means "from this time, heat to this temperature", and it lasts until the next one, carrying over midnight into the next day.
- Typically there are 4 to 9 setpoints a day.
- Times are seconds since midnight, on a 15-minute grid.
- Temperatures are in °C, from 9 to 32, edited in 0.5 °C steps. The stored values can be raw floats; the device displays them rounded to 0.5.
- See `sample-schedule.json` in this folder. It is invented data.
- Every change must come out as a list of these operations (the TypeScript types are in `frontend/src/model.ts`):
  - set a setpoint's temperature;
  - move its time;
  - add a setpoint;
  - delete a setpoint.

  Changes you make to the day structure must be expressible with these four operations. Anything else, such as copying a day, is a series of them.
- Live context is available too, if you want it:
  - the room's current temperature;
  - the current target;
  - whether a manual override is active, which happens when someone changed the temperature on the device or in an app, against the schedule;
  - the current time in the home's time zone.

## Hard constraints

- **Nothing is ever sent to the thermostat.** Edits end in a preview of the would-be request, produced by a Home Assistant service; that preview is where this work ends.
- **Platform:**
  - It is a Home Assistant dashboard card, a custom element (Lit 3 and TypeScript are used today, but they're not mandatory).
  - It runs inside HA's frontend, nested in several shadow roots, inside a dashboard grid. The card's own width is unrelated to the screen width.
  - It must follow HA's theme CSS variables in both light and dark themes.
  - Targets: HA's iOS and Android companion apps (WebViews), desktop browsers, and wall-mounted kiosk tablets.
- **Accessibility:**
  - It must be operable by keyboard and screen reader.
  - It must respect `prefers-reduced-motion`.
  - Touch targets must be at least 44 px.
- **Weight:** today's card is about 12 KB gzip. Size matters on phones, so justify what you spend, with numbers.

## What you must not read

So that your work stays independent, do not open:

- anything under `docs/` other than this folder;
- any file under `frontend/` other than `frontend/src/model.ts` and the installed packages in `frontend/node_modules`.

## Optional reference

The vendor's dashboard archive mentioned above is at `REFERENCE_PATH`. It is minified JS and HTML, and it is the person's own page: read it if you want, but copy no IDs, serials, names or schedule values from it. Treat it as one data point, not a target.

## What to deliver

1. **Explore before you converge.** Sketch at least three directions that are genuinely different from each other, in a few lines each. Then pick one and say why.
2. **Build a working prototype** of the one you picked. It should be interactive, open from a local static server, use the sample data, and show its motion and touch for real. Drive it with Playwright, using touch emulation and the reduced-motion and dark-theme settings, and save screenshots and frame sequences.
   - Chromium: `~/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
   - `playwright-core` is in `frontend/node_modules`.
3. **Write `REPORT.md`** in your own folder, under 2,000 words, covering:
   - the idea, as the person would experience it;
   - the directions you rejected;
   - how to build it in this setting (libraries with gzip sizes);
   - risks and what you could not verify.

Write only inside your own folder. Change nothing else.
