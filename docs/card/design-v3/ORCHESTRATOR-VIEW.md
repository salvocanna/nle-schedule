# Orchestrator's view of design v3 (not an agent report)

This file is my reading of the four reports and of their screenshots. The reports themselves are `d1/REPORT.md` to `d4/REPORT.md`, saved verbatim.

## Where the four independent designers converged

These are strong signals, because none of the designers saw the others' work:

- **The week:** all four show the week as seven temperature-coloured strips (d4 uses vertical columns), with "now" marked on today.
- **Opening a day:** tapping a day grows it in place into an editor, while the other days stay visible as smaller strips. Nobody chose a modal or a new screen.
- **Rejected by all four:**
  - a 24-hour dial;
  - a paintable heat map (and its flood of ops);
  - one long scrolling week;
  - a plain list of cards, called "the functional card again".
- **Motion:** none uses Framer Motion. Each wrote a small spring of 0.5–1 KB. The card bundle lands at 16–19 KB gzip.
- **Touch:** the value is shown above the finger, temperature moves in fixed steps of about 14–26 px per 0.5 °C, there is hysteresis against a trembling finger, and an off-axis jitter is ignored.

## Where they split: two families for the open day

| Family | Designs | Day editor | Precision trick |
|---|---|---|---|
| Ladder | d1, d4 | Vertical rows, one per period; bar length is the temperature; separate time handle | d4: the bar's scale zooms to 44 px/°C while held |
| Chart | d2, d3 | Horizontal step curve with draggable dots | The time axis zooms around the finger on narrow cards |

## My take

- **On phones, the ladder family is stronger.** Every target is 44 px by construction, time and temperature never share a gesture, and nothing needs a zoom mode.
  - d1 is the cleanest of the screenshots.
  - d4's "scale zooms while you hold" is the best single idea for the "slow, not oversensitive" feel.
- **On wide cards, d2's chart reads best.** It shows the day's shape at a glance, and its mini-week sits under the chart.
- **d3 is the weakest visually.** Its labels overlap, the 17° pill is clipped at the edge, and an orange-only ramp makes neighbouring temperatures hard to tell apart.
- **Candidate synthesis:** d1's ladder plus d4's zooming scale below about 620 px of card width, and d2's chart above it, with the week strips shared by both.
- **Not yet judged:** how any of them feels under a real thumb. All the gearing numbers come from emulation.

## Caveats

- **My error in the sample data:** `sample-schedule.json` (mine) had two setpoints at 12:00 on Saturday and on Sunday. All four designers spent effort on that conflict. Their handling of it is still useful, because real data could contain the same thing.
- **A real bug found by d1:** `model.diff` reuses a deleted key for a new setpoint, so a delete followed by an add shows up as a single "change". This affects the current card's review list.
