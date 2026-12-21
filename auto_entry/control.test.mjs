import test from "node:test";
import assert from "node:assert/strict";
import { controller, defaults, controls } from "./control.mjs";
const geo = ["car", "tracker"].map((k) => ({
  id: "sensor." + k + "_home_open_request",
  disabled: false,
}));
function setup(opts = {}, door = false) {
  const e = {
    id: "drive",
    name: "Drive",
    type: door ? "door" : "gate",
    lock: "lock.entry",
    closeSeconds: 10,
    control: {
      ...defaults(),
      disabled: false,
      autocloseDisabled: false,
      duration: 5,
      cover: "cover.drive",
      ...opts,
    },
  };
  const states = new Map();
  const set = (id, state) => states.set(id, { state });
  const request = (i, a, v) =>
    set(geo[i].id.replace("open_request", a + "_request"), String(v));
  for (const i of [0, 1])
    for (const a of ["open", "close"]) request(i, a, false);
  const calls = [];
  const ctrl = controller({
    async call(type, cmd) {
      assert.equal(type, "call_service");
      calls.push(cmd.service);
    },
  });
  const config = { language: "pl" };
  function step(sec, overrides = {}) {
    const row = { state: "opened", closed: false, moving: false, ...overrides };
    ctrl.update(e, row, states, sec * 1000, config);
    return row;
  }
  return { step, calls, set, request, config, e, ctrl };
}
const closed = { closed: true, state: "closed" };
test("global and local disable suppress actions, GeoTrigger and timers", () => {
  const { config, e, step, calls, request } = setup({ geo });
  request(0, "open", true);
  config.disabled = true;
  assert.deepEqual(step(1, closed).actions, {});
  config.disabled = false;
  e.control.disabled = true;
  step(2, closed);
  assert.equal(step(10).autoAt, null);
  assert.deepEqual(calls, []);
});
test("open wins over close across sources, then close only once", () => {
  const { step, calls, request } = setup({ geo });
  request(0, "close", true);
  request(1, "open", true);
  step(0, closed);
  step(1, closed);
  assert.equal(step(10).blocked, "held");
  request(1, "open", false);
  step(11);
  step(12);
  step(15);
  assert.deepEqual(calls, ["open_cover", "close_cover"]);
});
test("per-source open inhibit keeps close signal, unknown inputs fail closed", () => {
  const { step, calls, request } = setup({
    geo: [{ ...geo[0], disabled: true }],
  });
  request(0, "open", true);
  step(0, closed);
  request(0, "close", "unavailable");
  assert.equal(step(1).blocked, "missing");
  request(0, "close", true);
  step(2);
  step(4);
  assert.deepEqual(calls, ["close_cover"]);
});
test("blockers reset delay, failed close sends one alert per recipient", () => {
  const { step, calls, set } = setup({
    blocks: [
      {
        id: "binary_sensor.safe",
        mode: "level",
        value: "off",
        seconds: 0,
        autoOnly: false,
      },
      { id: "event.motion", mode: "pulse", seconds: 10, autoOnly: false },
    ],
    notify: ["notify.phone"],
  });
  assert.equal(step(0).autoAt, null);
  set("binary_sensor.safe", "on");
  set("event.motion", new Date(0).toISOString());
  assert.equal(step(9).autoAt, null);
  assert.equal(step(10).autoAt, 15000);
  set("binary_sensor.safe", "off");
  step(15);
  set("binary_sensor.safe", "on");
  step(16);
  step(21);
  step(52);
  step(99);
  assert.deepEqual(calls, ["close_cover", "create", "phone"]);
  assert.equal(step(100, closed).failed, false);
});
test("door only locks with closed contact, notifies on open leaf", () => {
  const { step, calls } = setup({}, true);
  step(0, { lock: "unlocked" });
  step(5, { lock: "unlocked" });
  assert.deepEqual(calls, ["create"]);
  step(7, { ...closed, lock: "locked" });
  step(8, { ...closed, lock: "unlocked" });
  step(13, { ...closed, lock: "unlocked" });
  step(14, { ...closed, lock: "locked" });
  step(60, { ...closed, lock: "locked" });
  assert.deepEqual(calls, ["create", "lock"]);
});
test("cycle never guesses after restart, accepts observed opening", () => {
  const { step, calls } = setup({ cover: null, cycle: "switch.pulse" });
  assert.deepEqual(step(0).actions, {});
  step(1, { moving: true, state: "opening" });
  step(2);
  step(7);
  assert.deepEqual(calls, ["turn_on"]);
});
test("invalid outputs and durations rejected", () => {
  for (const bad of [
    { cover: "cover.all" },
    { cycle: "script.test" },
    { duration: 0 },
    { duration: 1.5 },
    { geo: [geo[0], geo[0]] },
  ])
    assert.throws(() => controls({ ...defaults(), ...bad }, true));
});
const motion = {
  id: "binary_sensor.motion",
  value: "true",
  mode: "pulse",
  seconds: 1,
  autoOnly: true,
};
test("latched true pulse expires in one second, then full 5s delay", () => {
  const { step, calls, set } = setup({ blocks: [motion] });
  const states = new Map(),
    ctrl = controller({
      async call(type, cmd) {
        calls.push(cmd.service);
      },
    });
  const e = {
    id: "gate",
    type: "gate",
    control: {
      ...defaults(),
      cover: "cover.gate",
      disabled: false,
      autocloseDisabled: false,
      duration: 5,
      blocks: [motion],
    },
  };
  const tick = (ms, state, changed) => {
    states.set(motion.id, {
      state,
      last_changed: new Date(changed).toISOString(),
      last_updated: new Date(ms).toISOString(),
    });
    const r = { state: "opened", closed: false, moving: false };
    ctrl.update(e, r, states, ms, {});
    return r;
  };
  assert.equal(tick(0, "true", 0).autoAt, null);
  assert.ok(tick(999, "true", 0).actions.close);
  assert.equal(tick(1000, "true", 0).autoAt, 6000);
  assert.equal(tick(3000, "true", 0).autoAt, 6000);
  tick(4000, "false", 4000);
  assert.equal(tick(5000, "true", 5000).autoAt, null);
  assert.equal(tick(5200, "false", 5200).autoAt, null);
  assert.equal(tick(6000, "false", 5200).autoAt, 11000);
  tick(10999, "false", 5200);
  assert.deepEqual(calls, []);
  tick(11000, "false", 5200);
  assert.deepEqual(calls, ["close_cover"]);
});
test("level blocks indefinitely, lost input stays blocked, clearing starts delay", () => {
  const { step, set, calls } = setup({
    blocks: [{ ...motion, mode: "level", autoOnly: false, seconds: 0 }],
  });
  set(motion.id, "true");
  assert.equal(step(0).autoAt, null);
  assert.equal(step(100000).actions.close, undefined);
  set(motion.id, "unavailable");
  assert.equal(step(100001).autoAt, null);
  set(motion.id, "off");
  assert.equal(step(100002).autoAt, 100007000);
  step(100007);
  assert.deepEqual(calls, ["close_cover"]);
});
test("cycle stop during closing and reopen only after motion stops", () => {
  const { step, calls, request } = setup({
    geo,
    cover: null,
    cycle: "button.cycle",
  });
  request(0, "open", true);
  step(0, { state: "closing", moving: true });
  step(1, { state: "closing", moving: true });
  assert.deepEqual(calls, ["press"]);
  step(4, { state: "partial" });
  step(6, { state: "partial" });
  assert.deepEqual(calls, ["press", "press"]);
});
test("info and error distinguish global disable, GeoTrigger hold and missing blocker", () => {
  const { config, step, request, set } = setup({
    geo,
    blocks: [{ ...motion, mode: "level", seconds: 0 }],
  });
  config.language = "pl";
  config.disabled = true;
  assert.equal(step(0).info, "Sterowanie wyłączone w całym systemie");
  config.disabled = false;
  assert.equal(step(1).error, "Brak sygnału czujki blokującej");
  set(motion.id, "off");
  request(1, "open", true);
  const row = step(2);
  assert.equal(row.info, "GeoTrigger żąda otwarcia");
  assert.equal(row.error, "OK");
  assert.equal(row.autoAt, null);
  request(1, "open", false);
  assert.equal(step(3).autoAt, 8000);
});
test("duration edits do not replay an active GeoTrigger request", () => {
  const { step, e, calls, request } = setup({ geo });
  request(0, "open", true);
  step(0, closed);
  e.control.duration = 30;
  step(5, closed);
  assert.deepEqual(calls, ["open_cover"]);
});
