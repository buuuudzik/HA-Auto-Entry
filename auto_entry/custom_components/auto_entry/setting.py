"""Persistent automation settings shared by the switch and number platforms."""

from homeassistant.exceptions import HomeAssistantError, Unauthorized
from homeassistant.helpers.device_registry import DeviceInfo

from . import DOMAIN


class Setting:
    _attr_should_poll = False
    _attr_has_entity_name = True
    _in_hass = False

    def __init__(self, row, connected):
        self.entity_id = row["id"]
        self._key = row["id"]
        self._attr_unique_id = self.entity_id.split(".", 1)[1]
        self._identity = (row["name"], row["type"])
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, row["device"])},
            name=row["name"],
            manufacturer="AutoEntry",
            model=row["type"].title(),
        )
        self._attr_translation_key = row["kind"]
        if row["kind"] == "car_control":
            self._attr_icon = "mdi:car-connected"
        if row["kind"] == "geo_disabled":
            self._attr_translation_placeholders = {"source": row["source"]}
        self._value = None
        self.apply(row, connected)

    async def async_added_to_hass(self):
        self._in_hass = True

    async def async_will_remove_from_hass(self):
        self._in_hass = False

    def apply(self, row, connected):
        if self._value == row["value"] and self.available == connected:
            return
        self._value = row["value"]
        self._attr_available = connected
        if self._in_hass:
            self.async_write_ha_state()

    async def write_setting(self, value):
        user_id = self._context.user_id if self._context else None
        if user_id:
            user = await self.hass.auth.async_get_user(user_id)
            if not user or not user.is_admin:
                raise Unauthorized()
        payload = {"id": self._key, "value": value}
        async with self.hass.data[DOMAIN].post(
            "http://localhost/setting", json=payload
        ) as response:
            if response.status != 200:
                raise HomeAssistantError("AutoEntry setting rejected")
