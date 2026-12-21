"""AutoEntry inhibit switches."""

from homeassistant.components.switch import SwitchEntity
from .setting import Setting


class DisableSwitch(Setting, SwitchEntity):
    _attr_icon = "mdi:cancel"

    @property
    def is_on(self):
        return self._value

    async def async_turn_on(self, **kwargs):
        await self.write_setting(True)

    async def async_turn_off(self, **kwargs):
        await self.write_setting(False)


async def async_setup_entry(hass, entry, async_add_entities):
    entry.runtime_data["switch"] = (DisableSwitch, async_add_entities)
