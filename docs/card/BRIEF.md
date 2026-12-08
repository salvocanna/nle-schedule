# Schedule card: brief (agreed 2026-12-08)

## Goal
A Lovelace card, shipped inside the `nle_schedule` integration, that:
- shows the **upcoming** heating schedule;
- lets the user **edit** it;
- is mobile-friendly, touch-first, responsive at every card width, with modern animations and transitions.

## Hard constraints for this phase
- **No writes.** "Save" becomes "Review changes": the card calls `nle_schedule.preview_set_schedule` (response-only) with the edited schedule. It shows the diff and the exact PUT that *would* be sent; the integration logs it. Nothing reaches NLE. The integration has no write method.
- **Untouched entries stay byte-identical.** Raw floats are kept, e.g. 18.89972. Only the edited entries change. The preview diff must list nothing else (see `docs/OPEN_QUESTIONS.md` Q1).
- The edit rules match NLE's own editor (`docs/NLE_WEB_EDITOR_NOTES.md`):
  - times are 15-minute steps in [0, 86400);
  - no duplicate times within a day;
  - continuation entries can't be deleted;
  - a new entry's index is max+1;
  - RANGE uses `temp-min`/`temp-max`.
- Temperature step for edited values: 0.5 °C, provisional until Q1 is settled.
- Day `"0"` = Monday (verified live). Times are local wall-clock seconds since midnight.
- Only one install: the card comes with the integration, through the Marketplace.
- The card never sees the NLE key. It talks only to HA: entity state and the response-only services.
- The default view starts today, then shows the next 6 days.

## Data available to the card
- `sensor.<x>_schedule`: attributes `days`, `ver`, `name`, `schedule_mode`, `week_start`. The state is a 12-character hash that changes whenever the schedule changes.
- `sensor.<x>_scheduled_target` and `sensor.<x>_next_schedule_change`.
- `calendar.<x>_schedule`.
- `climate.living_room_nest`, from the other integration: the live target and room temperature, used for override context.
- Services `nle_schedule.get_schedule` and `nle_schedule.preview_set_schedule`, both returning a response.

## What the real schedule looks like
Measured on the live device; the data itself stays private.
- 5–9 setpoints a day; 51 in the week.
- Minimum gap 60 min. Typical clusters are three setpoints in 2 h (e.g. 07:45, 08:45, 09:45).
- Temps 17.75–22.53 °C as raw floats; 0.5 °C differences matter.
- Activity concentrates between 05:00 and 23:00; nights are long and flat.

## Card widths to design for
- 280 px: a narrow HA column or a small phone in a sections grid.
- 360 px: a phone.
- 768 px: a tablet.
- 1280 px: desktop, full-width panel view.

The size budget of a full 24 h horizontal timeline:

| Width | px per hour | 60-min gap |
|---|---|---|
| 1280 | ~37 | 37 px |
| 360 | ~12 | 12 px |
| 280 | ~10 | 10 px |

A touch target needs at least 44 px, so a full 24 h axis is too dense to edit by touch on a phone.
