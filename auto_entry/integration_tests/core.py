"""Run from auto_entry with Home Assistant Core installed."""

import asyncio
from types import SimpleNamespace
from homeassistant.exceptions import HomeAssistantError
from homeassistant.auth.const import GROUP_ID_ADMIN, GROUP_ID_USER
import tempfile
from homeassistant import auth, bootstrap, config_entries, core, loader, setup
from homeassistant.helpers import device_registry as dr, entity_registry as er


async def run(home):
    node = await asyncio.create_subprocess_exec(
        "node",
        "integration_tests/bridge.mjs",
        home,
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
    )
    assert await node.stdout.readline() == b"ready\n"
    hass = core.HomeAssistant(home)
    loader.async_setup(hass)
    hass.config.skip_pip = True
    config = {"auto_entry": {}, "http": {"server_host": "127.0.0.1"}}
    hass.config_entries = config_entries.ConfigEntries(hass, config)
    await loader.async_get_custom_components(hass)
    await bootstrap.async_load_base_functionality(hass)
    hass.auth = await auth.auth_manager_from_config(hass, [], [])
    request = "sensor.auto_entry_drive_status"

    async def wait_for(fn):
        async with asyncio.timeout(6):
            while not fn():
                await asyncio.sleep(0.05)

    try:
        assert await setup.async_setup_component(hass, "auto_entry", config)
        await hass.async_block_till_done()
        (entry,) = hass.config_entries.async_entries("auto_entry")
        print(entry.state)
        registry = er.async_get(hass)
        devices = dr.async_get(hass)
        sensors = lambda: er.async_entries_for_config_entry(registry, entry.entry_id)
        owners = lambda: dr.async_entries_for_config_entry(devices, entry.entry_id)
        await wait_for(lambda: len(sensors()) == 21)
        print([i.entity_id for i in sensors()])
        assert len(owners()) == 3 and all(
            i.device_id and i.unique_id for i in sensors()
        )
        assert registry.async_get(request).platform == "auto_entry"
        handler, _ = hass.data["websocket_api"]["auto_entry/status"]
        users = {}
        for name, groups, expected in [
            ("admin", [GROUP_ID_ADMIN], 2),
            ("user", [GROUP_ID_USER], 2),
            ("restricted", [], 0),
        ]:
            user = await hass.auth.async_create_user(name, group_ids=groups)
            users[name] = user
            assert user.is_admin == (name == "admin")
            result = asyncio.get_running_loop().create_future()
            connection = SimpleNamespace(
                user=user,
                send_result=lambda _, value: result.set_result(value),
                send_error=lambda *args: result.set_exception(RuntimeError(args)),
            )
            handler(hass, connection, {"id": 1, "type": "auto_entry/status"})
            view = await asyncio.wait_for(result, 3)
            assert len(view["statuses"]) == expected and "entities" not in str(view)
        preferences, _ = hass.data["websocket_api"]["auto_entry/preferences"]
        async def edit_settings(name, **kwargs):
            result = asyncio.get_running_loop().create_future()
            connection = SimpleNamespace(
                user=users[name],
                send_result=lambda _, value: result.set_result(value),
                send_error=lambda *args: result.set_exception(RuntimeError(args)),
            )
            preferences(hass, connection, {
                "id": 3, "type": "auto_entry/preferences", "entry": "drive", **kwargs,
            })
            return await asyncio.wait_for(result, 3)

        assert (await edit_settings("admin", pause=True))["pauseUntil"] > 0
        assert (await edit_settings("admin", pause=False))["pauseUntil"] is None
        settings = await edit_settings("admin")
        assert settings["duration"] == 60
        changes = {key: settings[key] for key in ("revision", "geo", "disabled", "autocloseDisabled")}
        changes["duration"] = 120
        changes["cameras"] = ["camera.garden", "camera.drive"]
        try:
            await edit_settings("user", changes=changes)
        except RuntimeError as err:
            assert "unauthorized" in str(err)
        else:
            raise AssertionError("Non-admin could edit settings")
        await edit_settings("admin", changes=changes)
        updated = await edit_settings("admin")
        assert updated["duration"] == 120
        assert updated["cameras"] == changes["cameras"]
        for expected in [[], ["camera.drive"], changes["cameras"]]:
            result = asyncio.get_running_loop().create_future()
            connection.user = SimpleNamespace(
                is_admin=False,
                permissions=SimpleNamespace(check_entity=lambda entity, policy:
                    not entity.startswith("camera.") or entity in expected),
            )
            handler(hass, connection, {"id": 5, "type": "auto_entry/status"})
            visible = await asyncio.wait_for(result, 3)
            drive = next(row for row in visible["statuses"] if row["id"] == "drive")
            assert drive["cameras"] == expected
            assert "open" in drive["actions"]

        auto_at = "sensor.auto_entry_drive_autoclose_at"
        assert hass.states.get(auto_at).attributes["device_class"] == "timestamp"
        assert hass.states.get(auto_at).state == "unknown"
        assert hass.states.get("sensor.auto_entry_drive_error").state == "OK"
        assert (
            hass.states.get("sensor.auto_entry_door_info").state
            == "Zone control disabled"
        )
        gate_command = "select.auto_entry_drive_command"
        door_command = "select.auto_entry_door_command"
        assert hass.states.get(gate_command).state == "idle"
        assert "stop" in hass.states.get(gate_command).attributes["options"]
        assert "stop" not in hass.states.get(door_command).attributes["options"]
        assert "step" in hass.states.get(gate_command).attributes["options"]
        assert "step" not in hass.states.get(door_command).attributes["options"]
        assert (
            registry.async_get(gate_command).device_id
            == registry.async_get(request).device_id
        )
        global_switch = "switch.auto_entry_disabled"
        local_switch = "switch.auto_entry_drive_disabled"
        geo_switch = "switch.auto_entry_drive_geo_car_home_disabled"
        number = "number.auto_entry_drive_autoclose_duration"

        async def change(entity, service, **extra):
            await hass.services.async_call(
                entity.split(".")[0],
                service,
                {"entity_id": entity, **extra},
                blocking=True,
                context=core.Context(user_id=users["admin"].id),
            )

        car_switch = "switch.auto_entry_drive_car_control"
        assert hass.states.get(car_switch).state == "on"
        await change(car_switch, "turn_off")
        await wait_for(lambda: hass.states.get(car_switch).state == "off")
        prefs = await edit_settings("admin")
        assert prefs["carControl"] is False
        assert hass.states.get(local_switch).state == "off"
        assert hass.states.get(geo_switch).state == "off"
        changes.update(revision=prefs["revision"], carControl=True)
        await edit_settings("admin", changes=changes)
        await wait_for(lambda: hass.states.get(car_switch).state == "on")
        await change(number, "set_value", value=85)
        await wait_for(lambda: float(hass.states.get(number).state) == 85)
        await change(geo_switch, "turn_on")
        await wait_for(lambda: hass.states.get(geo_switch).state == "on")
        commands = []

        async def fake_cover(call):
            commands.append((call.context.user_id, call.data["entity_id"]))

        hass.services.async_register("cover", "open_cover", fake_cover)
        cmd, _ = hass.data["websocket_api"]["auto_entry/command"]

        async def manual(name, target="drive", action="open", phase=None):
            nonlocal result
            result = asyncio.get_running_loop().create_future()
            connection.context = lambda _: core.Context(user_id=users[name].id)
            connection.user = users[name]
            connection.send_error = lambda *args: result.set_result(args[1])
            cmd(
                hass,
                connection,
                {
                    "id": 3,
                    "type": "auto_entry/command",
                    "action": action,
                    **({"expectedStep":phase} if phase else {}),
                    "entry": target,
                },
            )
            return await asyncio.wait_for(result, 3)

        for pause in (True, "today"):
            await edit_settings("admin", pause=pause)
            assert await manual("admin") == "automationPaused"
            assert await manual("admin", action="step") == "automationPaused"
            for action in ("open", "stop", "close", "step"):
                await change(gate_command, "select_option", option=action)
            assert hass.states.get(gate_command).state == "idle"
            assert not commands
            await edit_settings("admin", pause=False)
        assert await manual("restricted") == "unauthorized"
        await change("switch.auto_entry_door_disabled", "turn_off")
        hass.services.async_register("lock", "unlock", fake_cover)
        assert await manual("restricted", "door") == "unauthorized"
        assert hass.states.get(door_command).state == "idle"
        assert await manual("user", "door") == {}
        ack = hass.states.get(door_command)
        assert ack.state == "open_received"
        assert ack.context.user_id == users["user"].id
        assert commands == [(users["user"].id, "lock.entry")]
        commands.clear()
        for switch in (global_switch, local_switch):
            await change(switch, "turn_on")
            await wait_for(lambda: hass.states.get(switch).state == "on")
            assert await manual("admin") == ("systemOff" if switch == global_switch else "zoneOff")
            try:
                await change(gate_command, "select_option", option="open")
            except HomeAssistantError:
                pass
            else:
                raise AssertionError("Inhibited gate accepted a select command")
            assert hass.states.get(gate_command).state == "open_received"
            await change(switch, "turn_off")
            await wait_for(lambda: hass.states.get(switch).state == "off")
        assert not commands
        assert await manual("restricted", action="step") == "unauthorized"
        assert await manual("user", action="step") == {}
        ack = hass.states.get(gate_command)
        assert ack.state == "step_received" and ack.context.user_id == users["user"].id
        assert commands == [(users["user"].id, "cover.drive")]
        await asyncio.sleep(2)
        assert await manual("admin") == {}
        assert commands[-1] == (users["admin"].id, "cover.drive")
        connection.send_error = lambda *args: result.set_exception(RuntimeError(args))
        assert hass.states.get(request).state == "closed"
        position = "sensor.auto_entry_drive_percent_closed"
        assert (
            registry.async_get(position).device_id
            == registry.async_get(request).device_id
        )
        reading = hass.states.get(position)
        assert reading.state == "100"
        assert reading.attributes["unit_of_measurement"] == "%"
        assert reading.attributes["state_class"] == "measurement"
        assert reading.attributes["friendly_name"] == "Drive Gate position"
        assert hass.states.get("sensor.auto_entry_door_status").state == "locked"
        node.stdin.write(b"cycle\n")
        await node.stdout.readline()
        hass.services.async_register("button", "press", fake_cover)

        async def select(action):
            await hass.services.async_call(
                "select",
                "select_option",
                {"entity_id": gate_command, "option": action},
                blocking=True,
                context=core.Context(user_id=users["user"].id),
            )

        assert await manual("user", action="step", phase="stop") == "blocked"
        await select("open")
        assert hass.states.get(gate_command).state == "open_received"
        cycle_command = (users["user"].id, "button.cycle")
        assert commands[-1] == cycle_command
        await select("open_received")
        assert commands.count(cycle_command) == 1
        node.stdin.write(b"move\n")
        await wait_for(lambda: hass.states.get(request).state == "opening")
        await wait_for(
            lambda: (
                hass.states.get(position).state.isdigit()
                and 0 < int(hass.states.get(position).state) < 100
            )
        )
        reversal = asyncio.create_task(select("close"))
        await wait_for(lambda: commands.count(cycle_command) == 2)
        assert hass.states.get(gate_command).state == "close_received"
        assert not reversal.done()
        await asyncio.wait_for(reversal, 6)
        assert commands.count(cycle_command) == 3
        await wait_for(lambda: hass.states.get(request).state == "not_closed")
        assert hass.states.get(position).state == "unavailable"
        auto_switch = "switch.auto_entry_drive_autoclose_disabled"
        await change(auto_switch, "turn_off")
        await wait_for(lambda: hass.states.get(auto_switch).state == "off")
        assert hass.states.get(auto_at).state == "unknown"
        await change(auto_switch, "turn_on")
        await wait_for(lambda: hass.states.get(auto_at).state == "unknown")
        await asyncio.sleep(1.9)  # previous reversal and status poll
        result = asyncio.get_running_loop().create_future()
        connection.user = users["user"]
        handler(hass, connection, {"id": 4, "type": "auto_entry/status"})
        view = await asyncio.wait_for(result, 3)
        assert view["version"] == "0.3.16"
        assert view["appVersion"] == "0.3.17"
        drive = next(r for r in view["statuses"] if r["id"] == "drive")
        assert drive["cyclic"] and drive["needsSync"] and "recover" in drive["actions"]
        assert drive["stepPhase"] == "pulse"
        await select("step")
        assert hass.states.get(gate_command).state == "step_received"
        assert commands.count(cycle_command) == 4
        await select("step_received")
        assert commands.count(cycle_command) == 4
        await asyncio.sleep(5.6)  # 5 s relay guard plus the 200 ms status poll
        assert await manual("restricted", action="recover") == "unauthorized"
        assert await manual("user", action="recover") == {}
        assert commands.count(cycle_command) == 5
        assert await manual("admin", action="recover") == "commandBusy"
        assert commands.count(cycle_command) == 5
        assert await hass.config_entries.async_reload(entry.entry_id)
        await wait_for(
            lambda: (
                hass.states.get(request)
                and hass.states.get(request).state == "not_closed"
            )
        )
        node.stdin.write(b"admin\n")
        await node.stdout.readline()
        await node.stdout.readline()
        for groups in ([GROUP_ID_USER], [GROUP_ID_ADMIN]):
            user = await hass.auth.async_create_user("admin-mode", group_ids=groups)
            result = asyncio.get_running_loop().create_future()
            connection.user = user
            handler(hass, connection, {"id": 2, "type": "auto_entry/status"})
            view = await asyncio.wait_for(result, 3)
            assert bool(view.get("accessDenied")) == (not user.is_admin)
        node.stdin.write(b"clear\n")
        await wait_for(lambda: len(sensors()) == 1 and len(owners()) == 1)
        print("OK: live sensors, permissions, admin mode, reload, removal")
    finally:
        node.stdin.close()
        await node.wait()
        await hass.async_stop(force=True)


with tempfile.TemporaryDirectory() as home:
    asyncio.run(run(home))
