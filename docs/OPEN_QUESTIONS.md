# Open questions (to work through before phase 3 writes)

## Q1. Temperature precision: display vs write (raised 2026-12-08)
**Decided 2026-12-14:** see SCHEDULE_PLAN.md → Decision: temperature precision. Scenarios encoded in `tests/test_precision.py`.

Context:
- Stored setpoints are raw floats (e.g. 18.89972, 21.83307), some made with the dial.
- Labels round to 0.5 °C (half-to-even, matches the device).
- The write path is currently raw passthrough.

Concern: any rounding applied to an entry the user didn't edit changes it on the device. That is silent drift on every save. Rounding to 0.1 °C is smaller drift, not no drift.

To do:
- Simulate scenarios one by one.
- For each: record the input schedule, the request, the PUT body, what the device ends up with, and the diff on the next GET.
- Compare the options and write down a justified decision.

Scenarios, at least:
1. Round-trip with no edit (baseline, already proven identical live).
2. Edit one setpoint's temp on day X; every other entry must stay byte-identical.
3. Move one setpoint's time (15-min snap, like NLE's editor); its temp keeps its raw value.
4. Add a setpoint; what precision for a value the user asks for ("19.3")?
5. Delete a setpoint; continuation entries and neighbours stay untouched.
6. A dial edit lands between our GET and PUT (concurrency); detect it and abort.
7. A °F-origin value (odd floats) round-tripped through any conversion.
8. int vs float drift (18 vs 18.0) from JSON or tooling.
9. An agent builds a request from displayed labels (19 °C) instead of raw values.

Options to compare:
- (a) Raw passthrough with 0.5 °C labels (current).
- (b) Raw passthrough with 0.1 °C labels.
- (c) Normalise all entries on write (rejected unless the simulation says otherwise).
- (d) Snap only the edited value: to 0.5, to 0.1, or as given.

Deliverable: a decision with the reasoning in SCHEDULE_PLAN.md, plus tests encoding each scenario.
