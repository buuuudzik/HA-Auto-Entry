"""Live AutoEntry states from the local app's private Unix socket."""

import asyncio
import json
import logging
from datetime import datetime

import aiohttp
from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.helpers import device_registry as dr, entity_registry as er

from . import DOMAIN

_LOGGER = logging.getLogger(__name__)
ICONS = {"gate": "mdi:gate", "door": "mdi:door", "wicket": "mdi:gate-open"}


class EntrySensor(SensorEntity):
    _attr_should_poll = False
    _attr_has_entity_name = True
    _attr_extra_state_attributes = {"auto_entry": True}

    _in_hass = False

    async def async_added_to_hass(self):
        self._in_hass = True

    async def async_will_remove_from_hass(self):
        self._in_hass = False

    def __init__(self, row, connected):
        self.entity_id = row["id"]
        self._attr_unique_id = self.entity_id.split(".", 1)[1]
        device = row["device"]
        self._identity = (row["name"], row["type"])
        self._attr_device_info = dr.DeviceInfo(
            identifiers={(DOMAIN, device)},
            name=row["name"],
            manufacturer="AutoEntry",
            model=row["type"].title(),
        )
        self._attr_translation_key = row["kind"]
        if row["kind"] == "percent_closed":
            self._attr_native_unit_of_measurement = "%"
            self._attr_state_class = SensorStateClass.MEASUREMENT
        if row["kind"] == "autoclose_at":
            self._attr_device_class = SensorDeviceClass.TIMESTAMP
        self.apply(row, connected)

    def apply(self, row, connected):
        self._attr_icon = {
            "percent_closed": "mdi:percent",
            "error": "mdi:alert-circle-outline",
            "info": "mdi:information-outline",
            "autoclose_at": "mdi:clock-end",
        }.get(row["kind"], ICONS[row["type"]])
        available = connected and row["value"] != "unavailable"
        attrs = {"auto_entry": True}
        if available and row.get("geoWait"):
            attrs["geo_wait"] = row["geoWait"]
            attrs["entrance"] = row["name"]
        if (
            getattr(self, "_value", None) == row["value"]
            and self.available == available
            and self._attr_extra_state_attributes == attrs
        ):
            return
        self._attr_extra_state_attributes = attrs
        self._value = row["value"]
        self._attr_native_value = self._value if available else None
        if row["kind"] == "autoclose_at" and self._attr_native_value:
            self._attr_native_value = datetime.fromisoformat(self._value)
        self._attr_available = available
        if self._in_hass:
            self.async_write_ha_state()


async def async_setup_entry(hass, entry, async_add_entities):
    entry.runtime_data["sensor"] = (EntrySensor, async_add_entities)


def start_stream(hass, entry):
    registry = er.async_get(hass)
    devices = dr.async_get(hass)
    live = {}

    def reconcile(view):
        rows = view["entities"] + view.get("settings", [])
        # Build a selector per status row so an older Core never receives an unknown platform.
        rows += [
            {
                **row,
                "id": "select." + row["device"] + "_command",
                "kind": "command",
                "value": row["type"],
            }
            for row in view["entities"]
            if row["kind"] == "status"
        ]
        wanted = {row["id"] for row in rows}
        owners = {(DOMAIN, row["device"]) for row in rows}
        for item in er.async_entries_for_config_entry(registry, entry.entry_id):
            if (
                item.platform == DOMAIN
                and f"{item.domain}.{item.unique_id}" not in wanted
            ):
                registry.async_remove(item.entity_id)
        for device in dr.async_entries_for_config_entry(devices, entry.entry_id):
            if not owners.intersection(device.identifiers):
                devices.async_update_device(
                    device.id, remove_config_entry_id=entry.entry_id
                )
        for key in live.keys() - wanted:
            del live[key]
        new = {domain: [] for domain in entry.runtime_data}
        for row in rows:
            key = row["id"]
            if key in live:
                identity = (row["name"], row["type"])
                if live[key]._identity != identity:
                    device = devices.async_get_device(
                        identifiers={(DOMAIN, row["device"])}
                    )
                    if device:
                        devices.async_update_device(
                            device.id, name=row["name"], model=row["type"].title()
                        )
                    live[key]._identity = identity
                    live[key]._value = None
                live[key].apply(row, view["connected"])
            else:
                domain = key.split(".", 1)[0]
                factory, _ = entry.runtime_data[domain]
                live[key] = factory(row, view["connected"])
                new[domain].append(live[key])
        for domain, entities in new.items():
            if entities:
                entry.runtime_data[domain][1](entities)

    async def listen():
        timeout = aiohttp.ClientTimeout(total=None, sock_connect=5, sock_read=45)
        path = hass.config.path(".auto_entry", "cards.sock")
        while True:
            try:
                async with aiohttp.ClientSession(
                    connector=aiohttp.UnixConnector(path=path),
                    timeout=timeout,
                    read_bufsize=2**23,
                ) as client:
                    async with client.get("http://localhost/entities") as response:
                        response.raise_for_status()
                        async for line in response.content:
                            if line.strip():
                                reconcile(json.loads(line))
            except (aiohttp.ClientError, OSError, asyncio.TimeoutError) as err:
                _LOGGER.debug("AutoEntry disconnected: %s", err)
            except (KeyError, ValueError, TypeError):
                _LOGGER.exception("Invalid AutoEntry snapshot")
            for sensor in live.values():
                if sensor.available and sensor._in_hass:
                    sensor._attr_available = False
                    sensor.async_write_ha_state()
            await asyncio.sleep(3)

    entry.async_create_background_task(hass, listen(), "AutoEntry entity stream")
