"""Turn the weekly schedule into dated periods in local time."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, tzinfo
from typing import Any

from .schedule_tools import SECONDS_PER_DAY, describe, weekly_setpoints


@dataclass(frozen=True)
class Period:
    start: datetime
    end: datetime
    label: str
    point: dict[str, Any]


def _at(monday: date, offset: int, tz: tzinfo) -> datetime:
    # Wall-clock time: day offset, then seconds after that day's local midnight.
    day = monday + timedelta(days=offset // SECONDS_PER_DAY)
    return datetime.combine(day, time.min, tzinfo=tz) + timedelta(
        seconds=offset % SECONDS_PER_DAY
    )


def periods(
    schedule: dict[str, Any] | None,
    week_start: str,
    start: datetime,
    end: datetime,
    tz: tzinfo,
) -> list[Period]:
    """Periods overlapping [start, end). Each runs until the next setpoint."""
    if not schedule:
        return []
    points = weekly_setpoints(schedule, week_start)
    if not points:
        return []
    local_start = start.astimezone(tz)
    # Begin one week early so the period running at ``start`` is included.
    monday = local_start.date() - timedelta(days=local_start.weekday() + 7)
    out: list[Period] = []
    while True:
        starts = [_at(monday, p["offset"], tz) for p in points]
        next_monday = monday + timedelta(days=7)
        following = _at(next_monday, points[0]["offset"], tz)
        for i, point in enumerate(points):
            p_start = starts[i]
            p_end = starts[i + 1] if i + 1 < len(points) else following
            if p_start >= end:
                return out
            if p_end > start:
                out.append(Period(p_start, p_end, describe(point), point))
        monday = next_monday
