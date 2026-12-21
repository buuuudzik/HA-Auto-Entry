"""Autoclose delay in seconds."""

from homeassistant.components.number import NumberEntity, NumberMode
from .setting import Setting


class Duration(Setting, NumberEntity):
    _attr_native_min_value = 1
    _attr_native_max_value = 86400
    _attr_native_step = 1
    _attr_native_unit_of_measurement = "s"
    _attr_mode = NumberMode.BOX
    _attr_icon = "mdi:timer-outline"

    @property
    def native_value(self):
        return self._value

    async def async_set_native_value(self, value):
        await self.write_setting(value)


async def async_setup_entry(hass, entry, async_add_entities):
    entry.runtime_data["number"] = (Duration, async_add_entities)
