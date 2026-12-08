"""Calendar view of the schedule: one event per setpoint period. Read-only."""

from __future__ import annotations

from datetime import datetime, timedelta

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .const import CONF_WEEK_START, DOMAIN
from .coordinator import NLEScheduleCoordinator
from .schedule_tools import WEEK_START_MONDAY
from .timeline import Period, periods


async def async_setup_entry(hass: HomeAssistant, entry, async_add_entities: AddEntitiesCallback) -> None:
    async_add_entities([ScheduleCalendar(entry.runtime_data)])


def _event(period: Period) -> CalendarEvent:
    return CalendarEvent(
        start=period.start,
        end=period.end,
        summary=period.label,
        description=f"Scheduled {period.point.get('type')} setpoint",
    )


class ScheduleCalendar(CoordinatorEntity[NLEScheduleCoordinator], CalendarEntity):
    _attr_has_entity_name = True
    _attr_translation_key = "schedule"
    _attr_icon = "mdi:thermostat"

    def __init__(self, coordinator: NLEScheduleCoordinator) -> None:
        super().__init__(coordinator)
        self._attr_unique_id = f"{coordinator.device_id}_calendar"
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, coordinator.device_id)})

    def _periods(self, start: datetime, end: datetime) -> list[Period]:
        week_start = self.coordinator.config_entry.options.get(CONF_WEEK_START, WEEK_START_MONDAY)
        return periods(self.coordinator.schedule, week_start, start, end, dt_util.get_default_time_zone())

    @property
    def event(self) -> CalendarEvent | None:
        """The period running now."""
        now = dt_util.now()
        current = next(
            (p for p in self._periods(now, now + timedelta(seconds=1)) if p.start <= now < p.end),
            None,
        )
        return _event(current) if current else None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        return [_event(p) for p in self._periods(start_date, end_date)]
