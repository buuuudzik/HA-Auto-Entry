import { createApp, startWidgetBridge } from "../server.mjs";
import { createRuntime } from "../runtime.mjs";
import { createInterface } from "node:readline";
console.info = console.error;
const home = process.argv[2];
let sink;
const r = createRuntime({
  ha: {
    connect(x) {
      sink = x;
    },
  },
  file: home + "/state.json",
});
const config = {
  language: "auto",
  widgetsAdminOnly: false,
  entries: [
    {
      type: "gate",
      name: "Drive",
      id: "drive",
      lamp: "light.gate",
      control: {
        cover: "cover.drive",
        disabled: false,
        autocloseDisabled: true,
        duration: 60,
        blocks: [],
        notify: [],
        geo: [{ id: "sensor.car_home_open_request", disabled: false }],
      },
      contact: "binary_sensor.limit",
      closedWhen: "on",
      openSeconds: 10,
      closeSeconds: 20,
    },
    {
      type: "door",
      name: "Door",
      id: "door",
      lock: "lock.entry",
      contact: "binary_sensor.door",
      closedWhen: "off",
    },
  ],
};
r.configure(config);
sink.snapshot(
  Object.entries({
    "light.gate": "off",
    "button.cycle": "unknown",
    "sensor.car_home_open_request": "false",
    "sensor.car_home_close_request": "false",
    "binary_sensor.limit": "on",
    "binary_sensor.door": "off",
    "lock.entry": "locked",
  }).map(([entity_id, state]) => ({ entity_id, state })),
  "Europe/Warsaw",
);
const socket = await startWidgetBridge(r, home),
  app = createApp(r, { home, ingress: "127.0.0.1" });
await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
const installed = await (
  await fetch("http://127.0.0.1:" + app.address().port + "/api/widgets", {
    method: "POST",
  })
).json();
if (!installed.cardsCurrent || !installed.integrationCurrent)
  throw Error(JSON.stringify(installed));
app.close();
console.log("ready");
for await (const line of createInterface({ input: process.stdin })) {
  if (line === "cycle") {
    const next = structuredClone(r.panel().config);
    delete next.entries[0].control.cover;
    next.entries[0].control.cycle = "button.cycle";
    r.configure(next);
  } else if (line === "move") {
    for (const [entity_id, state] of [
      ["light.gate", "on"],
      ["binary_sensor.limit", "off"],
    ])
      sink.event({ data: { entity_id, new_state: { state } } });
  } else if (line === "admin")
    r.configure({ ...config, widgetsAdminOnly: true });
  else if (line === "clear") r.configure({ ...config, entries: [] });
  console.log("done");
}
socket.closeAllConnections();
socket.close();
r.stop();
