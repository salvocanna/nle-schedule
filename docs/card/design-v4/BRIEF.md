# Design brief, round 4: a schedule editor that feels right in the hand

You are one of two designers working independently on the same brief. You will not see the other's work. There is no preferred answer.

## Why this round exists

Earlier prototypes for this card looked fine in screenshots, but when the person tried them on their phone, their verdict was:

> "Touch events [and] transitions are [not] at the minimum bar quality I would expect them to be."

So this round is judged on **feel first**: how touch, drag and motion behave under a real finger. A good-looking static design with mediocre feel fails.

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

## The quality bar (what "minimum" means here)

These are requirements, not suggestions. Measure each one and report the numbers.

- **Direct manipulation:** whatever is being dragged follows the finger on every frame, with no visible lag and no jumps, including at the start of a drag.
- **Intent, not noise:** a tap is never read as a drag, a vertical page scroll is never hijacked, and a resting or trembling finger never changes a value. A deliberate slow slide changes temperature in steady, predictable 0.5 °C steps.
- **Interruptible motion:** every transition (open, close, grow, shrink, reorder) can be interrupted mid-way by a new touch or tap and changes course smoothly from where it is, keeping its velocity. Nothing snaps, flickers, jumps or re-lays out visibly.
- **60 fps:** no dropped frames during drags and transitions on a mid-range phone. Animate transform and opacity; no layout thrash.
- **Feedback:** each step, snap and boundary is felt or seen (haptics where available, visual otherwise).
- **Responsive:** it is comfortable at every card width, from about 300 px to a wide desktop column, and in portrait and landscape.

## Hard constraints

- **Nothing is ever sent to the thermostat.** Edits end in a preview of the would-be request, produced by a Home Assistant service; that preview is where this work ends.
- **Platform:**
  - It is a Home Assistant dashboard card, a custom element. Lit 3 and TypeScript are used today, but they are not mandatory.
  - It runs inside HA's frontend, nested in several shadow roots, inside a dashboard grid. The card's own width is unrelated to the screen width.
  - It must follow HA's theme CSS variables in both light and dark themes.
  - Targets: HA's iOS and Android companion apps (WebViews, including iOS Safari's WebKit), desktop browsers, and wall-mounted kiosk tablets.
- **Accessibility:**
  - It must be operable by keyboard and screen reader.
  - It must respect `prefers-reduced-motion`. Reduced motion means gentler motion, not a broken or lifeless UI.
  - Touch targets must be at least 44 px.
- **Libraries are allowed.** Use whatever gesture, animation or physics library gives the best result. Size is a cost to report (gzip KB, and what you get for it), not a limit. Today's card is about 12 KB gzip.

## What you must not read

So that your work stays independent, do not open:

- anything under `docs/` other than `docs/card/design-v4/` (your own folder and this brief);
- any file under `frontend/` other than `frontend/src/model.ts` and the installed packages in `frontend/node_modules`.

## How to verify

Screenshots cannot show feel. You must also measure it:

- **Frame timing** during each drag and transition (for example with `requestAnimationFrame` deltas or the Long Animation Frames API), with CPU throttling to simulate a phone.
- **Finger-to-pixel lag:** the distance between the synthetic finger position and the dragged element, frame by frame.
- **Gesture tests:** slow slides, fast flicks, a trembling finger, a vertical scroll that starts on a draggable element, and an interrupted transition.
- **WebKit:** test in Playwright's WebKit as well as Chromium. If you have an iOS Simulator tool, also test in Mobile Safari there with real touch paths.
- Chromium: `~/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`. `playwright-core` is in `frontend/node_modules`.

## What to deliver, in your own folder

1. **A working prototype** that opens from a local static server, uses the sample data, and is self-contained: an `index.html` plus its built files, with no external network requests, so it can be published as a single page for the person to try on their phone.
2. **Measurements:** the raw numbers and the scripts that produce them.
3. **`REPORT.md`, written by you**, under 2,000 words:
   - the idea, as the person would experience it;
   - how each item of the quality bar is met, with the measured numbers;
   - the libraries used, with gzip sizes;
   - the directions you rejected;
   - risks, and what you could not verify.

Use no real names, rooms, IDs or personal details anywhere; the card title is "Heating". Write only inside your own folder. Commit your folder to your branch when done. Do not push.
