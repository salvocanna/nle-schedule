"""Schedule sensors: the schedule itself, what it asks for now, and what's next."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import UnitOfTemperature
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .coordinator import NLEScheduleCoordinator
from .schedule_tools import day_key_names, display_order, display_temp, sha256_json
from .timeline import Period, periods


async def async_setup_entry(hass: HomeAssistant, entry, async_add_entities: AddEntitiesCallback) -> None:
    coordinator: NLEScheduleCoordinator = entry.runtime_data
    async_add_entities(
        [
            ScheduleSensor(coordinator),
            ScheduledTargetSensor(coordinator),
            NextChangeSensor(coordinator),
        ]
    )


class _Base(CoordinatorEntity[NLEScheduleCoordinator], SensorEntity):
    _attr_has_entity_name = True

    def __init__(self, coordinator: NLEScheduleCoordinator, key: str) -> None:
        super().__init__(coordinator)
        self._attr_unique_id = f"{coordinator.device_id}_{key}"
        self._attr_translation_key = key
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, coordinator.device_id)},
            name=f"{coordinator.config_entry.title} schedule",
            manufacturer="No Longer Evil",
            model="Schedule (read-only)",
        )

    def _now_and_next(self) -> tuple[Period | None, Period | None]:
        now = dt_util.now()
        items = periods(
            self.coordinator.schedule, self.coordinator.day_zero, now, now + timedelta(days=8), dt_util.get_default_time_zone()
        )
        current = next((p for p in items if p.start <= now < p.end), None)
        upcoming = next((p for p in items if p.start > now), None)
        return current, upcoming


class ScheduleSensor(_Base):
    """State: short hash of the schedule, so every change is recorded.

    Attributes hold the schedule verbatim; the recorder keeps them as history.
    """

    _attr_icon = "mdi:calendar-clock"

    def __init__(self, coordinator: NLEScheduleCoordinator) -> None:
        super().__init__(coordinator, "schedule")

    @property
    def native_value(self) -> str | None:
        schedule = self.coordinator.schedule
        return sha256_json(schedule)[:12] if schedule else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        schedule = self.coordinator.schedule or {}
        return {
            "ver": schedule.get("ver"),
            "name": schedule.get("name"),
            "schedule_mode": schedule.get("schedule_mode"),
            "days": schedule.get("days"),
            # Which weekday each API day key is (a fact), and the on-screen order (a preference).
            "day_keys": day_key_names(self.coordinator.day_zero),
            "display_order": display_order(self.coordinator.day_zero, self.coordinator.first_day),
            # For the card: which entry to preview against, and the full hash for stale checks.
            "config_entry_id": self.coordinator.config_entry.entry_id,
            "sha256": sha256_json(schedule) if schedule else None,
        }


class ScheduledTargetSensor(_Base):
    """The temperature the schedule asks for right now (not the live target)."""

    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS
    _attr_suggested_display_precision = 1

    def __init__(self, coordinator: NLEScheduleCoordinator) -> None:
        super().__init__(coordinator, "scheduled_target")

    @property
    def native_value(self) -> float | None:
        current, _ = self._now_and_next()
        return current.point.get("temp") if current else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        current, _ = self._now_and_next()
        if not current:
            return {}
        return {
            "since": current.start.isoformat(),
            "until": current.end.isoformat(),
            "label": current.label,
            "display_temp": display_temp(current.point["temp"]) if "temp" in current.point else None,
            "type": current.point.get("type"),
            "temp_min": current.point.get("temp_min"),
            "temp_max": current.point.get("temp_max"),
        }


class NextChangeSensor(_Base):
    """When the schedule next changes, and to what."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP

    def __init__(self, coordinator: NLEScheduleCoordinator) -> None:
        super().__init__(coordinator, "next_change")

    @property
    def native_value(self):
        _, upcoming = self._now_and_next()
        return upcoming.start if upcoming else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        _, upcoming = self._now_and_next()
        if not upcoming:
            return {}
        return {
            "label": upcoming.label,
            "type": upcoming.point.get("type"),
            "temp": upcoming.point.get("temp"),
            "temp_min": upcoming.point.get("temp_min"),
            "temp_max": upcoming.point.get("temp_max"),
        }
