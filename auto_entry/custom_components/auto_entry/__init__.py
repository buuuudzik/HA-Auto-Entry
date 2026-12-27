"""AutoEntry devices and dashboard controls."""

import asyncio
import logging
from uuid import uuid4

import aiohttp
import voluptuous as vol
from homeassistant.exceptions import HomeAssistantError, Unauthorized

from homeassistant.auth.permissions.const import POLICY_READ, POLICY_CONTROL
from homeassistant.components import websocket_api
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, Platform
from homeassistant.config_entries import SOURCE_IMPORT
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.dispatcher import async_dispatcher_send

PLATFORMS = [Platform.SENSOR, Platform.SWITCH, Platform.NUMBER, Platform.SELECT]
DOMAIN = "auto_entry"
CONFIG_SCHEMA = cv.empty_config_schema(DOMAIN)


def card_view(result, user):
    """Only show a derived value if every source is readable."""
    if result["widgetsAdminOnly"] and not user.is_admin:
        return {"accessDenied": True, "statuses": []}
    return {
        "version": "0.3.16",
        "connected": result["connected"],
        "appVersion": result.get("appVersion"),
        "statuses": [
            {
                "cameras": [
                    camera for camera in status.get("cameras", [])
                    if user.is_admin or user.permissions.check_entity(camera, POLICY_READ)
                ],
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
                        "visualTarget",
                        "moving",
                        "lamp",
                        "error",
                        "info",
                        "disabled",
                        "blocked",
                        "autoBlocked",
                        "failed",
                        "needsSync",
                        "cyclic",
                        "stepPhase",
                        "scheduledOpen",
                        "pauseUntil",
                        "autoAt",
                        "duration",
                        "carControl",
                        "autocloseDisabled",
                    )
                    if key in status
                },
                **({
                    key: status[key]
                    for key in ("detection", "restartedBy", "motionDetected")
                    if key in status
                } if user.is_admin or all(
                    user.permissions.check_entity(entity, POLICY_READ)
                    for entity in status.get("detectionSources", [])
                ) else {}),
            }
            for status in result["statuses"]
            if user.is_admin
            or all(
                user.permissions.check_entity(entity, POLICY_READ)
                for entity in status["entities"]
            )
        ],
    }


class ActionBlocked(HomeAssistantError):
    """The device is not ready or the caller lacks access."""


async def run_command(hass, entry_id, action, context, user=None, widget=False, expected_step=None):
    """Dispatch both pulses with the caller's context and only after live checks."""
    session = hass.data[DOMAIN]
    async with session.get("http://localhost/view") as response:
        response.raise_for_status()
        result = await response.json()
    row = next((r for r in result["statuses"] if r["id"] == entry_id), None)
    if not result["connected"]:
        raise ConnectionError("AutoEntry offline")
    if not row or (user and not user.is_admin and (
        (widget and result["widgetsAdminOnly"]) or not all(
            user.permissions.check_entity(source, POLICY_READ) for source in row["entities"]
        )
    )):
        raise Unauthorized()
    if not widget:
        if row.get("pauseUntil"):
            return
        async_dispatcher_send(hass, f"{DOMAIN}_received_{entry_id}", action, context)
    if not widget and action in row.get("manualOnly", []):
        raise ActionBlocked("blocked")
    if action not in row.get("actions", {}):
        if action == "close" and (user is None or user.is_admin) and not row.get("pauseUntil"):
            async with session.post("http://localhost/failed", json={
                "id": entry_id, "blockedClose": True,
            }):
                pass
        raise ActionBlocked(row.get("reasons", {}).get(action, "blocked"))
    cmd = row["actions"][action]
    if expected_step is not None and (
        action != "step" or cmd.get("stepAction") != expected_step
    ):
        raise ActionBlocked("blocked")
    target = cmd["service_data"]["entity_id"]

    def permitted():
        return (
            user is None
            or user.is_admin
            or (
                not (widget and result["widgetsAdminOnly"])
                and all(
                    user.permissions.check_entity(source, POLICY_READ)
                    for source in row["entities"]
                )
                and user.permissions.check_entity(target, POLICY_CONTROL)
            )
        )

    if not permitted():
        raise Unauthorized()
    payload = {
        "id": entry_id,
        "action": action,
        "target": target,
        "token": uuid4().hex,
        "reverse": cmd.get("reverse", False),
        "cancel": cmd.get("cancel", False),
    }
    if "stepAction" in cmd:
        payload["stepAction"] = cmd["stepAction"]

    async def reserve():
        async with session.post("http://localhost/manual", json=payload) as response:
            if response.status != 200:
                raise ActionBlocked("Action blocked")
            return await response.json()

    if await reserve() != cmd:
        raise ActionBlocked("Action changed")
    if widget:
        if action == "recover":
            action = "step"
        # Mirror an accepted request without invoking the select service again.
        async_dispatcher_send(hass, f"{DOMAIN}_received_{entry_id}", action, context)
    if cmd.get("cancel"):
        return

    async def pulse():
        await hass.services.async_call(
            cmd["domain"],
            cmd["service"],
            cmd["service_data"],
            blocking=True,
            context=context,
        )

    try:
        await pulse()
        if cmd.get("reverse"):
            payload["resume"] = True
            async with asyncio.timeout(31):
                while True:
                    await asyncio.sleep(0.2)
                    if not permitted():
                        raise Unauthorized()
                    next_cmd = await reserve()
                    if next_cmd.get("waiting"):
                        continue
                    if next_cmd != {k: v for k, v in cmd.items() if k != "reverse"}:
                        raise ActionBlocked("Action changed")
                    await pulse()
                    break
    except ActionBlocked:
        raise
    except (HomeAssistantError, ValueError, TimeoutError):
        async with session.post("http://localhost/failed", json=payload):
            pass
        raise


async def async_setup(hass, config):
    """Register status and control commands using the authenticated user."""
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
            vol.Optional("expectedStep"): vol.In(["open", "stop", "close"]),
            vol.Required("action"): vol.In(["open", "stop", "close", "step", "recover"]),
        }
    )
    @websocket_api.async_response
    async def command(_hass, connection, msg):
        try:
            await run_command(
                hass,
                msg["entry"],
                msg["action"],
                connection.context(msg),
                connection.user,
                widget=True,
                expected_step=msg.get("expectedStep"),
            )
            connection.send_result(msg["id"], {})
        except Unauthorized:
            connection.send_error(msg["id"], "unauthorized", "Access denied")
        except ActionBlocked as err:
            reason = str(err)
            connection.send_error(msg["id"], reason if reason.isalpha() else "blocked", "Action blocked")
        except HomeAssistantError:
            logging.getLogger(__name__).exception("AutoEntry service failed")
            connection.send_error(msg["id"], "service_failed", "Service failed")
        except (aiohttp.ClientError, OSError, asyncio.TimeoutError):
            connection.send_error(msg["id"], "offline", "AutoEntry unavailable")
        except (ValueError, KeyError):
            connection.send_error(msg["id"], "failed", "AutoEntry command failed")

    websocket_api.async_register_command(hass, command)

    @websocket_api.websocket_command({
        vol.Required("type"): "auto_entry/preferences",
        vol.Required("entry"): str,
        vol.Optional("pause"): vol.Any(bool, "today"),
        vol.Optional("changes"): {
            vol.Required("revision"): str,
            vol.Optional("systemDisabled"): bool,
            vol.Required("disabled"): bool,
            vol.Required("autocloseDisabled"): bool,
            vol.Optional("carControl"): bool,
            vol.Optional("cameras"): [vol.Match(r"^camera\.[a-z0-9_]+$")],
            vol.Required("duration"): vol.All(int, vol.Range(min=1, max=86400)),
            vol.Required("geo"): [{
                vol.Required("id"): str,
                vol.Required("disabled"): bool,
                vol.Optional("rules"): dict,
            }],
        },
    })
    @websocket_api.async_response
    async def preferences(_hass, connection, msg):
        if not connection.user.is_admin:
            connection.send_error(msg["id"], "unauthorized", "Access denied")
            return
        payload = {"entry": msg["entry"]}
        if "pause" in msg:
            payload["pause"] = msg["pause"]
        if "changes" in msg:
            payload["changes"] = msg["changes"]
        try:
            async with session.post("http://localhost/preferences", json=payload) as response:
                if response.status == 409:
                    connection.send_error(msg["id"], "conflict", "Check settings and reload")
                    return
                response.raise_for_status()
                result = await response.json()
                if not isinstance(result, dict):
                    raise ValueError
                connection.send_result(msg["id"], result)
        except (aiohttp.ClientError, OSError, asyncio.TimeoutError, ValueError):
            connection.send_error(msg["id"], "offline", "AutoEntry unavailable")

    websocket_api.async_register_command(hass, preferences)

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
