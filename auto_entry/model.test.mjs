import { test } from "node:test";
import assert from "node:assert/strict";
import { Gate, closedState, lockState, validate } from "./model.mjs";
import { createRuntime } from "./runtime.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
const e = {
  id: "front",
  type: "gate",
  name: "Front",
  contact: "binary_sensor.closed",
  closedWhen: "on",
  lamp: "light.test",
  openSeconds: 10,
  closeSeconds: 20,
};
const config = { language: "auto", entries: [e], widgetsAdminOnly: false };
const pulse = (g, start, n) => {
  for (let i = 0; i <= n; i++)
    g.update(false, i % 2 ? "off" : "on", start + i * 1000);
};
test("3 s from last edge, independent of lamp value, freeze at last edge", () => {
  const g = new Gate(e);
  g.update(true, "off", 0);
  pulse(g, 1000, 4);
  assert.equal(g.update(false, "on", 7999).state, "opening");
  assert.deepEqual(g.update(false, "on", 8000), {
    state: "partial",
    percent: 60,
    moving: false,
    closed: false,
  });
  assert.equal(g.update(false, "off", 9000).state, "moving");
  assert.equal(g.update(false, "off", 9150).percent, null);
  assert.equal(g.update(true, "off", 12000).percent, 100);
});
test("separate travel times and end stop", () => {
  const g = new Gate(e);
  g.update(true, "off", 0);
  pulse(g, 1000, 10);
  assert.equal(g.update(false, "on", 14000).percent, 0);
  g.update(false, "off", 15000);
  for (let i = 1; i <= 10; i++)
    g.update(false, i % 2 ? "on" : "off", 15000 + i * 1000);
  assert.equal(g.update(false, "off", 25000).percent, 50);
  assert.equal(g.update(false, "off", 25000).state, "closing");
  assert.equal(g.update(true, "off", 25001).percent, 100);
});
test("unknown position, startup, lost inputs and fresh last_changed", () => {
  const g = new Gate(e);
  assert.equal(g.update(false, "off", 5000).percent, null);
  assert.equal(g.update(false, "on", 6000).state, "moving");
  assert.equal(g.update(null, "on", 6200).state, "unknown");
  assert.equal(g.update(true, "unavailable", 6300).state, "unknown");
  assert.equal(g.update(false, "off", 7000, 6800).moving, true);
  assert.equal(g.update(false, "off", 9800, 6800).moving, false);
});
test("learn opening and closing only from a completed cycle", () => {
  let times;
  const g = new Gate(
    { ...e, openSeconds: null, closeSeconds: null },
    {},
    (v) => (times = v),
  );
  g.update(true, "off", 0);
  pulse(g, 1000, 9);
  g.update(false, "off", 13000);
  assert.equal(times, undefined);
  pulse(g, 14000, 11);
  g.update(true, "off", 25000);
  g.update(true, "off", 28000);
  assert.deepEqual(times, { open: 9, close: 11 });
  pulse(g, 30000, 3);
  assert.equal(g.update(false, "off", 33000).percent, 67);
});
test("lock and contact independent", () => {
  assert.equal(closedState({ ...e, closedWhen: "off" }, "on"), false);
  assert.equal(closedState(e, "unavailable"), null);
  assert.equal(lockState(false, "locked").state, "opened");
  assert.equal(lockState(true, "locked").state, "locked");
  assert.equal(lockState(true, "unlocked").state, "unlocked");
  assert.equal(lockState(true, "jammed").state, "jammed");
  assert.equal(lockState(null, "locked").state, "unknown");
});
test("reject duplicates, recursive sources and invalid times", () => {
  for (const bad of [
    { openSeconds: -1 },
    { lamp: e.contact },
    { contact: "sensor.auto_entry_other_status" },
    { type: "wicket", lock: "light.test" },
  ])
    assert.throws(() => validate({ ...config, entries: [{ ...e, ...bad }] }));
  assert.throws(() => validate({ ...config, entries: [e, e] }));
});
test("publish without events, persist config, disconnect", (t) => {
  t.mock.timers.enable({ apis: ["Date", "setInterval"], now: 100000 });
  let sink, view;
  const options = {
    file: mkdtempSync(tmpdir() + "/ae-") + "/data",
    ha: {
      connect(x) {
        sink = x;
      },
    },
  };
  const r = createRuntime(options);
  r.configure(config);
  r.subscribeEntities((v) => (view = v));
  sink.snapshot([
    { entity_id: e.contact, state: "on" },
    { entity_id: e.lamp, state: "off" },
  ]);
  const change = (entity_id, state) =>
    sink.event({ data: { entity_id, new_state: { state } } });
  assert.ok(r.logs().some((item) => item.event === "GeoTrigger.unassigned"));
  const request = "sensor.car_tesla_place_dom_open_request";
  change(request, "true");
  assert.equal(r.logs()[0].entity, request);
  const count = r.logs().length;
  change(request, "true");
  t.mock.timers.tick(200);
  assert.equal(r.logs().length, count);
  change(e.lamp, "on");
  change(e.contact, "off");
  t.mock.timers.tick(1000);
  change(e.lamp, "off");
  t.mock.timers.tick(3000);
  assert.equal(view.entities[1].value, 90);
  assert.equal(view.entities[0].value, "partial");
  sink.connection(false);
  assert.equal(view.connected, false);
  r.stop();
  const r2 = createRuntime(options);
  assert.deepEqual(r2.panel().config, config);
  r2.stop();
});
test("backup restores learned times, rejects invalid calibration, manual seconds take priority", () => {
  let sink;
  const r = createRuntime({
    file: mkdtempSync(tmpdir() + "/ae-") + "/data",
    ha: {
      connect(x) {
        sink = x;
      },
    },
  });
  const backup = {
    ...config,
    measurements: { front: { open: 12, close: 30 } },
  };
  r.configure(backup);
  assert.deepEqual(r.panel().statuses[0].learned, backup.measurements.front);
  assert.throws(() =>
    r.configure({
      ...backup,
      measurements: { front: { open: -1, close: 20 } },
    }),
  );
  assert.equal(r.panel().statuses[0].learned.open, 12);
  const g = new Gate(e, backup.measurements.front);
  g.update(true, "off", 0);
  pulse(g, 1000, 5);
  assert.equal(g.update(false, "off", 6000).percent, 50);
  r.stop();
});
test("contact leads the lamp, stale edge and attribute-only updates do not restart", () => {
  const g = new Gate(e);
  g.update(true, "off", 5000, 100);
  g.update(false, "off", 5100, 100);
  assert.equal(g.update(false, "on", 5500, 5450).state, "opening");
  assert.equal(g.update(false, "on", 8449, 5450).moving, true);
  assert.equal(g.update(false, "on", 8450, 5450).moving, false);
  assert.equal(g.update(false, "on", 8460, 5450).percent, null);
});
test("no false 100 percent when the closing timer runs out", () => {
  const g = new Gate(e);
  g.update(true, "off", 0);
  pulse(g, 1000, 10);
  g.update(false, "on", 14000);
  for (let i = 0; i < 24; i++)
    g.update(false, i % 2 ? "on" : "off", 15000 + 1000 * i);
  assert.equal(g.update(false, "on", 38500).percent, 99);
  assert.equal(g.update(true, "on", 39000).percent, 100);
});
test("zones cannot share an inhibit switch or an enabled actuator", () => {
  assert.throws(() =>
    validate({ ...config, entries: [e, { ...e, id: "front_autoclose" }] }),
  );
  const control = {
    disabled: false,
    autocloseDisabled: true,
    duration: 20,
    blocks: [],
    geo: [],
    notify: [],
    cover: "cover.gate",
  };
  assert.throws(() =>
    validate({
      ...config,
      entries: [
        { ...e, control },
        { ...e, id: "other", control },
      ],
    }),
  );
});
test("stale editor cannot overwrite HA disable switch, settings survive restart", () => {
  const opts = {
    ha: { connect() {} },
    file: mkdtempSync(tmpdir() + "/ae-") + "/data",
  };
  const runtime = createRuntime(opts);
  runtime.configure(config);
  const { revision } = runtime.panel();
  runtime.setting({ id: "switch.auto_entry_front_car_control", value: false });
  runtime.setting({ id: "switch.auto_entry_disabled", value: true });
  assert.throws(() => runtime.configure({ ...config, revision }));
  runtime.stop();
  const restored = createRuntime(opts);
  assert.equal(restored.panel().config.disabled, true);
  assert.equal(restored.panel().config.entries[0].control.carControl,false);
  restored.stop();
});
test("position follows repeated changes of direction from the last stop", () => {
  const g = new Gate({ ...e, control: { cycle: "button.cycle" } });
  g.update(true, "off", 0);
  pulse(g, 1000, 4);
  g.command("stop", 5100);
  assert.equal(g.update(false, "on", 8000).percent, 60);
  g.command("close", 8100);
  assert.equal(g.update(false, "off", 8200).state, "closing");
  g.update(false, "on", 9200);
  g.update(false, "off", 10200);
  g.command("stop", 10210);
  assert.equal(g.update(false, "off", 13200).percent, 70);
  assert.equal(g.update(false, "on", 13500).state, "opening");
  assert.equal(g.update(false, "off", 14500).percent, 60);
  assert.equal(g.update(null, "off", 14600).state, "unknown");
  assert.equal(g.update(false, "on", 14700, 14700).state, "moving");
});

test("widget preferences persist per entry, reject stale writes and preserve outputs", () => {
  let sink;
  const opts = {
    file: mkdtempSync(tmpdir() + "/ae-") + "/data",
    ha: { connect(value) { sink = value; } },
  };
  const runtime = createRuntime(opts);
  const control = { disabled: true, autocloseDisabled: true, duration: 60,
    blocks: [], notify: [], geo: [], cycle: "switch.drive" };
  runtime.configure({ ...config, entries: [{...e, control}, {
    type: "door", id: "door", name: "Door", lock: "lock.front",
    contact: "binary_sensor.door", closedWhen: "off",
  }] });
  const id = "sensor.car_tesla_place_dom_open_request";
  sink.snapshot([id, id.replace("_open_", "_close_")].map(entity_id => ({entity_id, state:"false"})));
  for (const entry of ["front", "door"]) {
    const current = runtime.preferences({ entry });
    assert.deepEqual(current.sources, [id]);
    const changes = { revision: current.revision, duration: 600, disabled: false,
      autocloseDisabled: false, geo: [{id, disabled: entry === "door"}] };
    runtime.preferences({ entry, changes });
    assert.throws(() => runtime.preferences({ entry, changes }));
    const saved = runtime.preferences({ entry });
    assert.equal(saved.duration, 600);
    assert.deepEqual(saved.geo, changes.geo);
    assert.throws(() => runtime.preferences({entry, changes:{...changes, revision:saved.revision, duration:0}}));
    if (entry === "door") runtime.preferences({entry, changes:{
      ...changes, revision:saved.revision, disabled:true, autocloseDisabled:true, geo:[],
    }});
  }
  runtime.stop();
  const restored = createRuntime(opts);
  const [gate, door] = restored.panel().config.entries;
  assert.equal(gate.control.cycle, control.cycle);
  assert.equal(gate.control.geo.length, 1);
  assert.equal(gate.control.disabled, false);
  assert.equal(door.control.disabled, true);
  assert.equal(door.control.autocloseDisabled, true);
  assert.deepEqual(door.control.geo, []);
  restored.stop();
});

test("pause is persisted per entrance independently of settings and expires after one hour", (t) => {
  t.mock.timers.enable({apis:["Date"], now:10000});
  let sink;
  const opts = {file:mkdtempSync(tmpdir()+"/ae-")+"/data",ha:{connect(value){sink=value;}}};
  let r = createRuntime(opts);
  r.configure({...config, entries:[e,{...e,id:"second",name:"Second",contact:"binary_sensor.second",lamp:"light.other"}]});
  sink.snapshot([]);
  const toggle = (entry,pause) => r.preferences({entry,pause});
  assert.equal(toggle("front",true).pauseUntil,3610000);
  r.stop();
  r = createRuntime(opts);
  sink.snapshot([]);
  const times = () => r.panel().statuses.map(x=>x.pauseUntil);
  assert.deepEqual(times(),[3610000,undefined]);
  sink.snapshot([],"Europe/Warsaw");
  assert.equal(toggle("second","today").pauseUntil,23*3600000);
  for (const action of ["open","stop","close"])
    assert.throws(()=>r.manual({id:"second",action}),/Entry paused/);
  toggle("second",false);
  assert.deepEqual(times(),[3610000,undefined]);
  t.mock.timers.tick(3600000);
  sink.snapshot([]);
  assert.deepEqual(times(),[undefined,undefined]);
  r.stop();
});

test("an undirected relay pulse discards earlier direction and position predictions",()=>{
  const gate=new Gate({...e,control:{cycle:"switch.relay"}});
  gate.update(true,"off",0);
  pulse(gate,1000,10);
  assert.equal(gate.update(false,"on",14000).percent,0);
  gate.command("pulse",14500);
  assert.equal(gate.update(false,"off",15000).state,"moving");
  assert.equal(gate.update(false,"off",18000).state,"not_closed");
  assert.equal(gate.update(true,"off",19000).percent,100);
});
