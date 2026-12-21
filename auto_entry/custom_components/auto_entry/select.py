"""One repeatable command selector per entrance."""

from homeassistant.components.select import SelectEntity
from homeassistant.exceptions import Unauthorized
from homeassistant.core import callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from . import DOMAIN, run_command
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

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(
            self.hass, f"{DOMAIN}_received_{self._entry_id}", self.record_command
        ))

    @callback
    def record_command(self, option, context):
        if option not in self._commands:
            return
        self.async_set_context(context)
        self._attr_current_option = option
        self.async_write_ha_state()
        self._attr_current_option = option + "_received"
        self.async_write_ha_state()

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
        self.record_command(option, context)
        await run_command(self.hass, self._entry_id, option, context, user)


async def async_setup_entry(hass, entry, async_add_entities):
    entry.runtime_data["select"] = (Command, async_add_entities)
