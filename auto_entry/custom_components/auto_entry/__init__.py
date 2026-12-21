"""AutoEntry devices and dashboard controls."""

import asyncio

import aiohttp
import voluptuous as vol
from homeassistant.exceptions import HomeAssistantError

from homeassistant.auth.permissions.const import POLICY_READ, POLICY_CONTROL
from homeassistant.components import websocket_api
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, Platform
from homeassistant.config_entries import SOURCE_IMPORT
from homeassistant.helpers import config_validation as cv

PLATFORMS = [Platform.SENSOR, Platform.SWITCH, Platform.NUMBER]
DOMAIN = "auto_entry"
CONFIG_SCHEMA = cv.empty_config_schema(DOMAIN)


def card_view(result, user):
    """Only show a derived value if every source is readable."""
    if result["widgetsAdminOnly"] and not user.is_admin:
        return {"accessDenied": True, "statuses": []}
    return {
        "version": "0.2.0",
        "connected": result["connected"],
        "statuses": [
            {
                "actions": [
                    action
                    for action, cmd in status.get("actions", {}).items()
                    if user.is_admin
                    or user.permissions.check_entity(
                        cmd["service_data"]["entity_id"], POLICY_CONTROL
                    )
                ],
                **{
                    key: status[key]
                    for key in (
                        "id",
                        "name",
                        "type",
                        "state",
                        "closed",
                        "lock",
                        "percent",
                        "moving",
                        "error",
                        "info",
                        "disabled",
                        "blocked",
                        "autoBlocked",
                        "failed",
                        "autoAt",
                        "duration",
                        "autocloseDisabled",
                    )
                    if key in status
                },
            }
            for status in result["statuses"]
            if user.is_admin
            or all(
                user.permissions.check_entity(entity, POLICY_READ)
                for entity in status["entities"]
            )
        ],
    }


async def async_setup(hass, config):
    """Register a read-only command using the authenticated user."""
    connector = aiohttp.UnixConnector(
        path=hass.config.path(".auto_entry", "cards.sock")
    )
    session = aiohttp.ClientSession(
        connector=connector, timeout=aiohttp.ClientTimeout(total=7)
    )

    hass.data[DOMAIN] = session

    @websocket_api.websocket_command(
        {
            vol.Required("type"): "auto_entry/command",
            vol.Required("entry"): str,
            vol.Required("action"): vol.In(["open", "stop", "close"]),
        }
    )
    @websocket_api.async_response
    async def command(_hass, connection, msg):
        try:
            async with session.get("http://localhost/view") as response:
                response.raise_for_status()
                result = await response.json()
            action = msg["action"]
            view = card_view(result, connection.user)
            row = next((r for r in view["statuses"] if r["id"] == msg["entry"]), None)
            if not row or action not in row["actions"]:
                connection.send_error(msg["id"], "blocked", "Action blocked")
                return
            raw = next(r for r in result["statuses"] if r["id"] == row["id"])
            cmd = raw["actions"][action]
            payload = {
                "id": row["id"],
                "action": action,
                "target": cmd["service_data"]["entity_id"],
            }
            async with session.post(
                "http://localhost/manual", json=payload
            ) as response:
                if response.status != 200 or await response.json() != cmd:
                    connection.send_error(msg["id"], "blocked", "Action blocked")
                    return
            try:
                await hass.services.async_call(
                    cmd["domain"],
                    cmd["service"],
                    cmd["service_data"],
                    blocking=True,
                    context=connection.context(msg),
                )
            except (HomeAssistantError, ValueError, TimeoutError):
                async with session.post("http://localhost/failed", json=payload):
                    pass
                raise
            connection.send_result(msg["id"], {})
        except (
            aiohttp.ClientError,
            OSError,
            asyncio.TimeoutError,
            HomeAssistantError,
            ValueError,
            KeyError,
        ):
            connection.send_error(msg["id"], "failed", "AutoEntry command failed")

    websocket_api.async_register_command(hass, command)

    @websocket_api.websocket_command({"type": "auto_entry/status"})
    @websocket_api.async_response
    async def status(_hass, connection, msg):
        try:
            async with session.get("http://localhost/view") as response:
                response.raise_for_status()
                result = await response.json()
            connection.send_result(msg["id"], card_view(result, connection.user))
        except (
            aiohttp.ClientError,
            OSError,
            asyncio.TimeoutError,
            ValueError,
            KeyError,
            TypeError,
        ):
            connection.send_error(
                msg["id"], "auto_entry_unavailable", "AutoEntry is unavailable."
            )

    async def close(_event):
        await session.close()

    hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, close)
    websocket_api.async_register_command(hass, status)
    if DOMAIN in config and not hass.config_entries.async_entries(DOMAIN):
        hass.async_create_task(
            hass.config_entries.flow.async_init(
                DOMAIN, context={"source": SOURCE_IMPORT}, data={}
            )
        )
    return True


async def async_setup_entry(hass, entry):
    from .sensor import start_stream

    entry.runtime_data = {}
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    start_stream(hass, entry)
    return True


async def async_unload_entry(hass, entry):
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
