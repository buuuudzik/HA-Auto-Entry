"""One repeatable command selector per entrance."""

from homeassistant.components.select import SelectEntity
from homeassistant.exceptions import Unauthorized
from . import run_command
from .setting import Setting


class Command(Setting, SelectEntity):
    _attr_icon = "mdi:gesture-tap-button"
    _attr_current_option = "idle"

    def __init__(self, row, connected):
        self._entry_id = row["device"].removeprefix("auto_entry_")
        super().__init__(row, connected)

    def apply(self, row, connected):
        if self._value != row["type"]:
            self._commands = (
                ["open", "stop", "close"]
                if row["type"] == "gate"
                else ["open", "close"]
            )
            self._attr_options = [
                "idle",
                *self._commands,
                *(a + "_received" for a in self._commands),
            ]
            self._attr_current_option = "idle"
        super().apply(row, connected)

    async def async_select_option(self, option):
        # Acknowledgements are never interpreted as new commands.
        if option not in self._commands:
            return
        context = self._context
        user = None
        if context and context.user_id:
            user = await self.hass.auth.async_get_user(context.user_id)
            if not user:
                raise Unauthorized()
        self._attr_current_option = option
        self.async_write_ha_state()
        self._attr_current_option = option + "_received"
        self.async_write_ha_state()
        await run_command(self.hass, self._entry_id, option, context, user)


async def async_setup_entry(hass, entry, async_add_entities):
    entry.runtime_data["select"] = (Command, async_add_entities)
