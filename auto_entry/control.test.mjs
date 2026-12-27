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
  if (opts.cycle) set(opts.cycle, opts.cycle.startsWith("switch.") ? "off" : "unknown");
  const request = (i, a, v) =>
    set(geo[i].id.replace("open_request", a + "_request"), String(v));
  for (const i of [0, 1])
    for (const a of ["open", "close"]) request(i, a, false);
  const calls = [], logs = [], notifications = [];
  const ctrl = controller({
    async call(type, cmd) {
      assert.equal(type, "call_service");
      calls.push(cmd.service);
      if (cmd.domain==="notify") notifications.push(cmd.service_data);
    },
  }, (id, event, details) => logs.push({ id, event, ...details }));
  const config = { language: "pl" };
  function step(sec, overrides = {}) {
    const row = { state: "opened", closed: false, moving: false, ...overrides };
    ctrl.update(e, row, states, sec * 1000, config);
    return row;
  }
  return { step, calls, notifications, logs, set, request, config, e, ctrl, states };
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
  const { step: pulse, recover, ...directional } = step(0, { state: "not_closed" }).actions;
  assert.deepEqual(directional, {});
  assert.equal(pulse.stepAction, "pulse");
  assert.equal(recover.stepAction, "pulse");
  step(1, { moving: true, state: "opening" });
  step(2);
  step(7);
  assert.deepEqual(calls, ["turn_on"]);
});
test("step uses one direction or stop per request with a cover or separate contacts", () => {
  for (const opts of [{}, {
    cover: null, open: "button.open", stop: "button.stop", close: "button.close",
  }]) {
    const { step, ctrl, calls } = setup({ autocloseDisabled: true, ...opts });
    const press = (sec, state, expected) => {
      const { actions } = step(sec, state);
      assert.equal(actions.step?.stepAction, expected);
      const cmd = ctrl.reserve("drive", "step", "token");
      assert.equal(cmd.reverse, undefined);
      assert.equal(cmd.service, opts.open ? "press" : expected + "_cover");
      if (opts.open) assert.equal(cmd.service_data.entity_id, opts[expected]);
    };
    const partial = { state: "partial" };
    press(1, closed, "open");
    assert.equal(step(1.9, closed).actions.step, undefined);
    press(2, { state: "opening", moving: true }, "stop");
    assert.equal(step(4.9, partial).actions.step, undefined);
    press(5, partial, "close");
    press(6, { state: "closing", moving: true }, "stop");
    press(9, partial, "open");
    assert.deepEqual(calls, []);
  }
});
test("step sends the same single pulse for all phases of a cyclic contact", () => {
  const { step, ctrl } = setup({ cover: null, cycle: "button.cycle", autocloseDisabled: true });
  for (const [sec, state, physical] of [
    [1, closed, "open"],
    [2, { state: "opening", moving: true }, "stop"],
    [5, { state: "partial" }, "close"],
    [6, { state: "closing", moving: true }, "stop"],
    [9, { state: "partial" }, "open"],
  ]) {
    assert.equal(step(sec, state).actions.step?.stepAction, physical);
    assert.deepEqual(ctrl.reserve("drive", "step", "token"), {
      domain: "button", service: "press", service_data: { entity_id: "button.cycle" },
      stepAction: physical,
    });
  }
});
test("step permits stopping but does not bypass closing blocks or guess a direction", () => {
  const { step, ctrl, set } = setup({
    cover: null, cycle: "switch.pulse", autocloseDisabled: true,
    blocks: [{ ...motion, autoOnly: false, mode: "level" }],
  });
  set(motion.id, "on");
  assert.equal(step(0, closed).actions.step?.stepAction, "open");
  assert.equal(step(1, { state: "not_closed" }).reasons.step, "obstacle");
  assert.equal(step(2, { state: "opening", moving: true }).actions.step?.stepAction, "stop");
  ctrl.reserve("drive", "step", "token");
  assert.equal(step(5, { state: "partial" }).reasons.step, "obstacle");
  assert.equal(step(6, { ...closed, pauseUntil: 10000 }).reasons.step, "automationPaused");
  set(motion.id, "off");
  set("switch.pulse", "on");
  assert.equal(step(10, closed).actions.step, undefined);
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
test("cycle stop during closing and reopen only after motion stops", async () => {
  const { step, calls, request } = setup({
    geo,
    cover: null,
    cycle: "button.cycle",
  });
  request(0, "open", true);
  step(0, { state: "closing", moving: true });
  await Promise.resolve();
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
  assert.equal(step(3).info, "Trwa odliczanie do zamknięcia");
  request(1, "close", true);
  assert.equal(step(4).info, "GeoTrigger żąda zamknięcia");
});
test("duration edits do not replay an active GeoTrigger request", () => {
  const { step, e, calls, request } = setup({ geo });
  request(0, "open", true);
  step(0, closed);
  e.control.duration = 30;
  step(5, closed);
  assert.deepEqual(calls, ["open_cover"]);
});
test("two cars, release handoff and a new hold inside the closing delay", () => {
  const { step, calls, request } = setup({ geo, autocloseDisabled: true });
  request(0, "open", true);
  step(0, closed);
  request(1, "open", true);
  step(3);
  request(0, "open", false);
  request(0, "close", true);
  const held = step(4);
  assert.equal(held.actions.close, undefined);
  assert.equal(held.autoAt, null);
  step(10);
  request(1, "open", false);
  step(11);
  request(1, "open", true);
  step(11.9);
  step(13);
  assert.deepEqual(calls, ["open_cover"]);
  request(1, "open", false);
  step(14);
  step(14.99);
  assert.deepEqual(calls, ["open_cover"]);
  step(15);
  step(30);
  assert.deepEqual(calls, ["open_cover", "close_cover"]);
});
test("last release does not close with autoclose off and no explicit CLOSE", () => {
  const { step, calls, request } = setup({ geo, autocloseDisabled: true });
  request(0, "open", true);
  step(0);
  request(0, "open", false);
  step(1);
  request(1, "open", true);
  step(1.5);
  step(2);
  request(1, "open", false);
  step(3);
  step(4);
  step(8);
  assert.deepEqual(calls, []);
});
test("missing GeoTrigger data never represents a release", () => {
  const { step, calls, request } = setup({ geo, autocloseDisabled: true });
  request(0, "open", true);
  step(0);
  request(0, "open", "unavailable");
  step(1);
  request(0, "open", false);
  step(3);
  step(10);
  assert.deepEqual(calls, []);
});
const cycleOpts = {
  cycle: "button.cycle",
  cover: null,
  autocloseDisabled: true,
};
const opening = { moving: true, state: "opening" };
const partial = { moving: false, state: "partial" };
test("cycle reversal only after a quiet lamp, one continuation, same caller", () => {
  const { step, ctrl } = setup(cycleOpts);
  assert.equal(step(0, opening).actions.close.reverse, true);
  ctrl.reserve("drive", "close", "caller");
  step(2, opening);
  assert.deepEqual(ctrl.resume("drive", "close", "button.cycle", "caller"), {
    waiting: true,
  });
  step(4, opening);
  assert.deepEqual(ctrl.resume("drive", "close", "button.cycle", "caller"), {
    waiting: true,
  });
  step(5, partial);
  assert.throws(() => ctrl.resume("drive", "close", "button.cycle", "other"));
  assert.equal(
    ctrl.resume("drive", "close", "button.cycle", "caller").service,
    "press",
  );
  assert.throws(() => ctrl.resume("drive", "close", "button.cycle", "caller"));
});
test("an opening request cancels a queued manual closing impulse", () => {
  const { step, ctrl, calls, request } = setup({ ...cycleOpts, geo });
  step(0, opening);
  ctrl.reserve("drive", "close", "caller");
  request(1, "open", true);
  step(1, opening);
  step(4, partial);
  assert.throws(() => ctrl.resume("drive", "close", "button.cycle", "caller"));
  assert.deepEqual(calls, []);
});
test("another car cancels a queued GeoTrigger reversal", () => {
  const { step, calls, request } = setup({ ...cycleOpts, geo });
  request(0, "close", true);
  step(0, opening);
  step(1, opening);
  assert.deepEqual(calls, ["press"]);
  request(1, "open", true);
  step(2, opening);
  step(5, partial);
  assert.deepEqual(calls, ["press"]);
});
test("stop, inhibit, lost inputs, beam or timeout invalidate a reversal", () => {
  for (const why of ["stop", "disabled", "missing", "beam", "timeout"]) {
    const { step, set, config, ctrl } = setup({
      ...cycleOpts,
      blocks: [{ ...motion, mode: "level", autoOnly: false, seconds: 0 }],
    });
    set(motion.id, "off");
    step(0, opening);
    ctrl.reserve("drive", "close", "user");
    if (why === "stop") {
      assert.equal(step(1, opening).actions.stop.cancel, true);
      ctrl.reserve("drive", "stop", "other");
    }
    if (why === "disabled") config.disabled = true;
    if (why === "missing")
      step(2, { state: "unknown", moving: null, closed: null });
    if (why === "beam") {
      set(motion.id, "on");
      step(2, opening);
      set(motion.id, "off");
    }
    step(why === "timeout" ? 31 : 4, partial);
    assert.throws(
      () => ctrl.resume("drive", "close", "button.cycle", "user"),
      why,
    );
  }
});
test("dedicated close takes priority, stop still uses cyclic output", () => {
  const { step } = setup({ ...cycleOpts, close: "switch.close" });
  const r = step(0, opening);
  assert.equal(r.actions.close.service_data.entity_id, "switch.close");
  assert.equal(r.actions.close.reverse, undefined);
  assert.equal(r.actions.stop.service_data.entity_id, "button.cycle");
  assert.equal(r.actions.open, undefined);
});
test("active geo close takes priority over a manual open but STOP is available", () => {
  const { step, request, ctrl, calls } = setup({ ...cycleOpts, geo });
  request(0, "close", true);
  assert.equal(step(0, closed).actions.open, undefined);
  assert.ok(step(1, opening).actions.stop);
  ctrl.reserve("drive", "stop", "caller");
  step(5, partial);
  step(10, partial);
  assert.deepEqual(calls, []);
});
test("manual STOP cancels the queued restart of a GeoTrigger reversal", async () => {
  const { step, ctrl, calls, request } = setup({ ...cycleOpts, geo });
  request(0, "open", true);
  step(0, { state: "closing", moving: true });
  await Promise.resolve();
  assert.equal(
    step(1, { state: "closing", moving: true }).actions.stop.cancel,
    true,
  );
  ctrl.reserve("drive", "stop", "caller");
  step(4, partial);
  step(10, partial);
  assert.deepEqual(calls, ["press"]);
});
test("a stop without acknowledgement cannot trigger a delayed automatic restart", async () => {
  const { step, calls, request } = setup({ ...cycleOpts, geo });
  request(0, "open", true);
  step(0, { state: "closing", moving: true });
  step(4, partial);
  assert.deepEqual(calls, ["press"]);
  step(31, partial);
  await Promise.resolve();
  step(40, partial);
  assert.deepEqual(calls, ["press"]);
});
const eventRule = {
  id: "event.domofon_motion",
  mode: "pulse",
  value: "on",
  seconds: 10,
  autoOnly: true,
};
test("an event extends its own validity, then the full zone delay starts", () => {
  const { step, set, calls } = setup({ blocks: [eventRule] });
  set(eventRule.id, new Date(0).toISOString());
  assert.equal(step(8).autoAt, null);
  set(eventRule.id, new Date(9000).toISOString());
  assert.equal(step(18.9).autoAt, null);
  assert.equal(step(19).autoAt, 24000);
  step(23.9);
  assert.deepEqual(calls, []);
  step(24);
  assert.deepEqual(calls, ["close_cover"]);
});
test("inverted events only permit autoclose during a fresh event window", () => {
  const { step, set } = setup({ blocks: [{ ...eventRule, inversed: true }] });
  set(eventRule.id, "unavailable");
  assert.equal(step(0).autoAt, null);
  set(eventRule.id, new Date(1000).toISOString());
  assert.equal(step(2).autoAt, 7000);
  assert.equal(step(11).autoAt, null);
});
for (const type of ["gate", "door", "wicket"])
  test(
    type +
      " requires every detector to clear, including inverted input and hold time",
    () => {
      const { step, set, e, calls } = setup(
        {
          blocks: [
            eventRule,
            { ...motion, mode: "level", seconds: 4, inversed: true },
          ],
        },
        type !== "gate",
      );
      e.type = type;
      const row =
        type === "gate"
          ? {}
          : { closed: true, state: "unlocked", lock: "unlocked" };
      set(motion.id, "false");
      set(eventRule.id, new Date(0).toISOString());
      assert.equal(step(0, row).blockers.length, 2);
      assert.equal(step(12, row).autoAt, null);
      set(motion.id, "true");
      assert.equal(step(13, row).autoAt, null);
      assert.equal(step(16.9, row).autoAt, null);
      assert.equal(step(17, row).autoAt, 22000);
      step(22, row);
      assert.deepEqual(calls, [type === "gate" ? "close_cover" : "lock"]);
    },
  );
test("presence interrupts GeoTrigger closing between the stop and restart", async () => {
  const { set, request, step, calls } = setup({
    ...cycleOpts,
    geo,
    blocks: [eventRule],
  });
  set(eventRule.id, new Date(0).toISOString());
  request(0, "open", true);
  step(10, opening);
  request(0, "open", false);
  request(0, "close", true);
  step(11, opening);
  step(12, opening);
  assert.deepEqual(calls, ["press"]);
  await Promise.resolve();
  set(eventRule.id, new Date(13000).toISOString());
  step(13, opening);
  step(16, partial);
  step(21, partial);
  assert.deepEqual(calls, ["press"]);
  step(23, partial);
  step(24, partial);
  assert.deepEqual(calls, ["press", "press"]);
});
test("inversion is validated and persisted in a backup", () => {
  const c = { ...defaults(), blocks: [{ ...eventRule, inversed: true }] };
  assert.equal(controls(c, true).blocks[0].inversed, true);
  assert.throws(() =>
    controls({ ...c, blocks: [{ ...eventRule, inversed: "false" }] }, true),
  );
});

test("motion feedback follows the hold, tail and full restarted timer", () => {
  const { step, set, e } = setup({
    blocks: [{ ...motion, mode: "level", seconds: 2 }],
  });
  set(motion.id, "off");
  assert.equal(step(0).autoAt, 5000);
  set(motion.id, "on");
  assert.deepEqual(step(1).detection, {
    motion: true,
    phase: "level",
    timer: "paused",
  });
  set(motion.id, "off");
  assert.equal(step(2).detection.phase, "tail");
  const row = step(4);
  assert.equal(row.restartedBy, "motion");
  assert.equal(row.autoAt, 9000);
  set(motion.id, "unknown");
  assert.equal(step(5).detection, undefined);
  e.control.autocloseDisabled = true;
  set(motion.id, "on");
  assert.equal(step(6).detection.timer, undefined);
});

test("manual lock commands ignore stale readings without triggering automation", () => {
  const { step, calls } = setup({}, true);
  for (const lock of ["locked", "unlocked", "jammed", "unknown"]) {
    const row = step(0, { lock, state: "unknown", closed: null });
    assert.equal(row.actions.open.service, "unlock");
    assert.equal(row.actions.close.service, "lock");
    assert.deepEqual(row.manualOnly, ["open", "close"]);
  }
  assert.deepEqual(calls, []);
});

test("manual gate commands allow repeated direct actions but never guess a pulse", () => {
  for (const options of [
    {},
    {
      cover: undefined,
      open: "button.up",
      stop: "button.pause",
      close: "button.down",
    },
  ]) {
    const { step } = setup(options);
    for (const state of [closed, { state: "unknown", closed: null }, opening]) {
      const row = step(0, state);
      for (const action of ["open", "stop", "close"])
        assert.ok(row.actions[action]);
    }
  }
  const row = setup(cycleOpts).step(0, closed);
  assert.equal(row.reasons.stop, "unsafePulse");
  assert.equal(row.reasons.close, "unsafePulse");
});

test("log GeoTrigger changes and service result without repeating on refresh", async () => {
  const { step, request, logs } = setup({ geo });
  step(0, closed);
  request(0, "open", true);
  step(1, closed);
  await Promise.resolve();
  step(2, closed);
  assert.equal(logs.filter((l) => l.event === "GeoTrigger").length, 2);
  assert.deepEqual(logs.filter((l) => l.action).map((l) => l.event), [
    "command.sent", "command.accepted",
  ]);
  assert.equal(logs.find((l) => l.action).target, "cover.drive");
});

test("a second active blocking input does not conceal intercom motion", () => {
  const block = { ...motion, id: "binary_sensor.beam", mode: "level", seconds: 0 };
  const { step, set } = setup({ blocks: [eventRule, block] });
  set(eventRule.id, new Date(0).toISOString());
  set(block.id, "on");
  assert.equal(step(9).motionDetected, true);
  assert.equal(step(10).motionDetected, undefined);
  assert.equal(step(11).autoBlocked, true);
});

const carPair = "sensor.car_tesla_place_dom_open_request";
function vehicleScenario(door, rules, id = carPair, disabled = false) {
  const mock = setup({ geo:[{ id, disabled, rules }] }, door);
  let current;
  const event = (sec, kind, reading, otherOpen = false, details = {}) => {
    if (kind) current = { kind, time: sec * 1000, otherOpen, ...details };
    const active = ["D", "arrival", "resumedArrival"].includes(kind) || otherOpen || details.otherResumed === true;
    mock.states.set(id, { state:String(active), attributes:{ geo_trigger:true, auto_entry:current } });
    mock.set(id.replace("_open_", "_close_"), String(!!kind && kind !== "inside" && !active));
    return mock.step(sec, reading);
  };
  event(0, null, door ? { ...closed, lock:"locked" } : closed);
  return { ...mock, event };
}

test("resumed arrival opens only a confirmed closed gate and is not replayed by a held level", () => {
  for (const id of [carPair, "sensor.place_dom_open_request"]) {
    const { event, calls, step } = vehicleScenario(false, undefined, id);
    event(1, "resumedArrival", { ...closed, state: "closing", moving: true });
    step(2, closed);
    assert.deepEqual(calls, []);
    event(3, "resumedArrival", closed);
    step(4, { closed: false, state: "opened" });
    step(5, closed);
    assert.deepEqual(calls, ["open_cover"]);
  }
});

test("resumed arrival does not bypass close-only mode or the default door unlock rule", () => {
  const door = vehicleScenario(true);
  const gate = vehicleScenario(false, undefined, carPair, true);
  door.event(1, "resumedArrival", { ...closed, lock: "locked" });
  gate.event(1, "resumedArrival", closed);
  assert.deepEqual(door.calls, []);
  assert.deepEqual(gate.calls, []);
});

test("resumed arrival follows a custom door rule and another car's resumed hold does not open a gate", () => {
  const door = vehicleScenario(true, { arrival: "open" });
  const gate = vehicleScenario(false, undefined, "sensor.place_dom_open_request");
  door.event(1, "resumedArrival", { ...closed, lock: "locked" });
  gate.event(1, "parkOutside", closed, false, { otherResumed: true });
  assert.deepEqual(door.calls, ["unlock"]);
  assert.deepEqual(gate.calls, []);
});

test("gate delays departure, cancels on arrival and ignores released parking requests", () => {
  const { event, calls, step } = vehicleScenario(false);
  event(1,"D",closed);
  event(8,"departure");
  step(22.9);
  assert.deepEqual(calls, ["open_cover"]);
  event(22.99,"arrival");
  step(24);
  assert.deepEqual(calls, ["open_cover"]);
  event(28,"parkHome");
  step(29);
  assert.deepEqual(calls, ["open_cover","close_cover"]);
  step(40,closed);
  event(41,null,closed);
  assert.equal(calls.length,2);
});
test("gate closes at 15 seconds even if departure was brief, unless blocked", () => {
  const { event, calls, step } = vehicleScenario(false);
  event(1,"departure");
  event(2,null);
  step(15.99);
  assert.deepEqual(calls,[]);
  step(16);
  assert.deepEqual(calls,["close_cover"]);
});
test("any car at the place locks on departure and unlocks once only on arrival parking", () => {
  const { event, calls, step } = vehicleScenario(true,undefined,"sensor.place_dom_open_request");
  const locked = {...closed,lock:"locked"}, unlocked = {...closed,lock:"unlocked"};
  event(1,"D",locked);
  event(6,"P",locked);
  event(9,"departure",unlocked);
  step(10,unlocked);
  event(12,"arrival",locked);
  event(13,"parkOutside",locked);
  assert.deepEqual(calls,["lock"]);
  event(17,"arrival",locked);
  event(20,"parkHome",locked);
  step(21,unlocked);
  assert.equal(step(22,unlocked).autoAt,null);
  assert.equal(event(22,null,unlocked).autoAt,27000);
  step(23,locked);
  assert.deepEqual(calls,["lock","unlock"]);
});
test("locks never replay park on startup and ignore untyped car opens", () => {
  const { states, set, step, calls } = setup({geo:[{id:carPair,disabled:false}]},true);
  const locked = {...closed,lock:"locked"};
  states.set(carPair,{state:"false",attributes:{geo_trigger:true,auto_entry:{kind:"parkHome",time:1000}}});
  set(carPair.replace("_open_", "_close_"),"true");
  step(1,locked);
  set(carPair, "true");
  step(2,locked);
  assert.deepEqual(calls,[]);
});
test("rules allow custom actions and close-only cannot unlock", () => {
  const locked = {...closed,lock:"locked"};
  for (const disabled of [true,false]) {
    const { event, calls } = vehicleScenario(true,{D:"open",parkHome:"none"},carPair,disabled);
    event(1,"D",locked);
    event(3,"parkHome",locked);
    assert.deepEqual(calls, disabled ? [] : ["unlock"]);
  }
});
test("car rule validation and backup", () => {
  const config = rules => controls({...defaults(),geo:[{id:carPair,disabled:false,rules}]},true);
  assert.equal(config({delay:27}).geo[0].rules.delay,27);
  for (const bad of [{delay:-1},{delay:301},{delay:0.5},{arrival:"toggle"},{test:"open"}])
    assert.throws(()=>config(bad));
});

test("do not replay a parking event on reconnect or use an old timestamp", () => {
  const locked = {...closed,lock:"locked"};
  const {set,states,step,calls}=vehicleScenario(true);
  set(carPair,"unavailable");
  step(1,locked);
  states.set(carPair,{state:"false",attributes:{geo_trigger:true,auto_entry:{kind:"parkHome",time:1000}}});
  step(2,locked);
  states.set(carPair,{state:"false",attributes:{geo_trigger:true,auto_entry:{kind:"parkHome",time:2000}}});
  step(13,locked);
  assert.deepEqual(calls,[]);
});
test("do not pulse a gate mid-opening on a car close or close through a blocker", () => {
  const {event,step,e,set,calls}=vehicleScenario(false);
  e.control.blocks=[{...motion,mode:"level", seconds:0}];
  set(motion.id,"off");
  step(1);
  event(2,"departure",{state:"opening",moving:true});
  step(18,{state:"opening",moving:true});
  set(motion.id,"on");
  step(19);
  set(motion.id,"off");
  step(20);
  assert.deepEqual(calls,[]);
  step(21);
  assert.deepEqual(calls,["close_cover"]);
});

test("return inside cancels delayed departure without reopening, even with a closed gate", () => {
  for (const id of [carPair,"sensor.place_dom_open_request"]) {
    const {event, step, calls, e} = vehicleScenario(false,undefined,id);
    e.control.autocloseDisabled = true;
    step(1);
    event(2,"departure");
    event(15,"inside");
    step(20);
    event(21,"inside",closed);
    step(22,closed);
    assert.deepEqual(calls,[]);
    event(24,"D",closed);
    assert.deepEqual(calls,["open_cover"]);
  }
});
test("after release, a full quiet interval with no blockers is required per gate or door", () => {
  for (const door of [false,true]) {
    const { step, calls, request, set } = setup({
      geo, blocks:[{...motion,mode:"level",seconds:0}],
    },door);
    const reading = door ? {...closed,lock:"unlocked"} : {};
    set(motion.id,"off");
    request(0,"open",true);
    step(0,reading);
    request(0,"open",false);
    assert.equal(step(1,reading).autoAt,6000);
    set(motion.id,"on");
    assert.equal(step(5,reading).autoAt,null);
    set(motion.id,"off");
    assert.equal(step(8,reading).autoAt,13000);
    step(12.99,reading);
    assert.deepEqual(calls,[]);
    step(13,reading);
    assert.deepEqual(calls,[door ? "lock" : "close_cover"]);
  }
});
test("inside cancels a queued approach open, then starts the configured countdown", () => {
  const { event, calls, step } = vehicleScenario(false);
  event(1,"arrival",{state:"unknown",closed:null});
  event(2,"inside",closed);
  step(3,closed);
  assert.deepEqual(calls,[]);
  assert.equal(event(4,"inside").autoAt,9000);
  step(8.99);
  assert.deepEqual(calls,[]);
  step(9);
  assert.deepEqual(calls,["close_cover"]);
});
test("an ignored car action and overlapping tracker request restart a door timer", () => {
  const { event, step, e, request, calls } = vehicleScenario(true);
  e.control.geo.push(geo[1]);
  const unlocked = {...closed,lock:"unlocked"};
  assert.equal(step(1,unlocked).autoAt,6000);
  assert.equal(event(5,"D",unlocked).autoAt,null);
  request(1,"open",true);
  step(6,unlocked);
  assert.equal(event(7,"inside",unlocked).autoAt,null);
  request(1,"open",false);
  assert.equal(step(10,unlocked).autoAt,15000);
  assert.equal(event(14,"P",unlocked).autoAt,null);
  assert.equal(event(20,null,unlocked).autoAt,25000);
  step(24.99,unlocked);
  assert.deepEqual(calls,[]);
  step(25,unlocked);
  assert.deepEqual(calls,["lock"]);
});
test("a new car event resets autoclose even without a level change", () => {
  const {step,states,calls} = vehicleScenario(true);
  const unlocked = {...closed,lock:"unlocked"};
  assert.equal(step(1,unlocked).autoAt,6000);
  states.set(carPair,{state:"false",attributes:{geo_trigger:true,auto_entry:{kind:"P",time:5000}}});
  assert.equal(step(5,unlocked).autoAt,10000);
  assert.equal(step(9,unlocked).autoAt,10000);
  assert.deepEqual(calls,[]);
  step(10,unlocked);
  assert.deepEqual(calls,["lock"]);
});

test("pause blocks manual controls, drops held requests and restarts full delay", () => {
  const {step, request, calls} = setup({geo});
  assert.equal(step(1).autoAt,6000);
  request(1,"open",true);
  assert.deepEqual(step(2,{...closed,pauseUntil:3602000}).actions,{});
  assert.equal(step(3601,{pauseUntil:3602000}).autoAt,null);
  step(3602,closed);
  assert.deepEqual(calls,[]);
  request(1,"open",false);
  assert.equal(step(3603).autoAt,3608000);
  step(3608);
  assert.deepEqual(calls,["close_cover"]);
});
test("pause and loss of occupancy both cancel delayed car closing", () => {
  for (const pause of [true,false]) {
    const {event,step,calls} = vehicleScenario(false);
    event(1,"departure");
    if (pause) step(2,{pauseUntil:5000});
    else event(2,"vacant");
    event(3,null,{pauseUntil:pause ? 5000 : 0, moving:true});
    assert.equal(step(16).departureAt,undefined);
    assert.deepEqual(calls,[]);
  }
});

import {weekClock, nextMidnight, ranges, checkedWeek} from "./web/week.js";
const week = Array(7).fill("-".repeat(96));
week[0]="-".repeat(32)+"OO"+"-".repeat(62);
test("weekly OPENED holds a gate and starts full autoclose delay after the slot",()=>{
  const {step,calls}=setup({week});
  const slot={day:0,quarter:32};
  assert.equal(step(1,{...closed,slot}).scheduledOpen,true);
  step(2,{slot});
  assert.equal(step(901,{slot:{day:0,quarter:33}}).autoAt,null);
  assert.deepEqual(calls,["open_cover"]);
  assert.equal(step(1801,{slot:{day:0,quarter:34}}).autoAt,1806000);
  step(1806);
  assert.deepEqual(calls,["open_cover","close_cover"]);
});
test("weekly unlock respects pauses and never relocks with autoclose off",()=>{
  const {step,calls}=setup({week,autocloseDisabled:true},true);
  const row={...closed,lock:"locked",slot:{day:0,quarter:32}};
  assert.deepEqual(step(1,{...row,pauseUntil:3000}).actions,{});
  assert.deepEqual(calls,[]);
  step(3,row);
  step(4,{...row,lock:"unlocked"});
  step(9000,{...closed,lock:"unlocked"});
  assert.deepEqual(calls,["unlock"]);
});
test("HA calendar handles quarter boundaries and Warsaw daylight saving changes",()=>{
  const local=weekClock("Europe/Warsaw");
  assert.deepEqual(local(Date.parse("2026-12-21T07:15Z")),{day:0,quarter:33});
  assert.deepEqual(local(Date.parse("2026-12-20T22:59Z")),{day:6,quarter:95});
  for (const [start,end] of [["2026-03-28T23:00Z","2026-03-29T22:00Z"],["2026-10-24T22:00Z","2026-10-25T23:00Z"]])
    assert.equal(nextMidnight(Date.parse(start),"Europe/Warsaw"),Date.parse(end));
  assert.deepEqual(ranges(checkedWeek(week)[0]),[{action:"OPENED",start:32,end:34}]);
  assert.throws(()=>checkedWeek(Array(7).fill("C".repeat(96))));
});

test("unreliable vehicle cancels queued departure even after the level cleared", () => {
  const {event,calls}=vehicleScenario(false);
  event(1,"departure");
  event(2,null);
  assert.equal(event(3,"unreliable").departureAt,undefined);
  event(16,null);
  assert.deepEqual(calls,[]);
});

const phone = {enabled:true, close:true, start:"motion", success:true, failure:true,
  seconds:20, android:["notify.mobile_app_fake"], ios:[], sources:["geo","schedule","manual"]};
test("opening signals use feedback, separate vibration patterns and never repeat on polls",()=>{
  const {step,ctrl,notifications}=setup({mobileAlerts:phone});
  step(1,closed);
  ctrl.reserve("drive","open","test");
  assert.equal(notifications.length,0);
  step(2,{state:"opening",moving:true});
  step(3,{state:"opening",moving:true});
  step(10);
  step(11);
  assert.deepEqual(notifications.map(n=>n.data.vibrationPattern),["0, 180, 160, 180, 160, 180","0, 300"]);
  assert.match(notifications[1].message,/Otwarte/);
});
test("door success requires actual unlock, accepted command alone times out once",()=>{
  const {step,ctrl,notifications}=setup({mobileAlerts:{...phone,start:"request"}},true);
  const locked={...closed,lock:"locked"};
  step(1,locked);
  ctrl.reserve("drive","open","test");
  step(5,locked);
  ctrl.reserve("drive","open","again");
  step(21,locked);
  step(22,locked);
  assert.deepEqual(notifications.map(n=>n.data.vibrationPattern),["0, 180, 160, 180, 160, 180","0, 1500"]);
  ctrl.reserve("drive","open","new");
  step(23,{...closed,lock:"unlocked"});
  assert.match(notifications.at(-1).message,/Odryglowane/);
});
test("cancel and disabled source do not leave a pending failure",()=>{
  const {step,ctrl,notifications}=setup({mobileAlerts:{...phone,sources:["manual"]},geo});
  step(1,closed);
  ctrl.reserve("drive","open","id");
  step(4,{state:"opening",moving:true});
  ctrl.reserve("drive","stop","stop");
  step(40,closed);
  assert.equal(notifications.length,1);
  const other=setup({mobileAlerts:{...phone,sources:["manual"]},geo});
  other.request(1,"open",true);
  other.step(1,closed);
  other.step(3);
  assert.equal(other.notifications.length,0);
});
test("close obstacle alert is cleared two seconds before the next timer without extra pulses",()=>{
  const block={...motion,mode:"level",seconds:0};
  const {step,notifications,set,calls}=setup({mobileAlerts:phone,blocks:[block]});
  set(block.id,"true");
  step(1);
  step(6);
  step(7);
  assert.equal(notifications.length,1);
  assert.equal(notifications[0].data.vibrationPattern,"0, 1500");
  set(block.id,"false");
  assert.equal(step(8).autoAt,13000);
  step(10.9);
  assert.equal(notifications.length,1);
  step(11);
  assert.equal(notifications[1].message,"clear_notification");
  assert.equal(notifications[1].data.tag,notifications[0].data.tag);
  step(13);
  assert.deepEqual(calls,["mobile_app_fake","mobile_app_fake","close_cover"]);
});
test("failed lock alert respects known upcoming autoclose and reports a jam",()=>{
  const {step,ctrl,notifications}=setup({mobileAlerts:phone,duration:60},true);
  const row={...closed,lock:"unlocked"};
  step(1,row);
  ctrl.reserve("drive","close","test");
  assert.equal(step(3,row).autoAt,63000);
  step(5,{...row,lock:"jammed"});
  assert.match(notifications[0].message,/Zacięty/);
  assert.equal(notifications[0].data.timeout,56);
  step(8,{...row,lock:"locked"});
  assert.equal(notifications.at(-1).message,"clear_notification");
});
test("mobile recipients are explicit and a phone cannot receive both profiles",()=>{
  for (const bad of [{android:[]},{ios:phone.android},{android:["notify.notify"]},{seconds:0}])
    assert.throws(()=>controls({...defaults(),mobileAlerts:{...phone,...bad}},true));
  assert.deepEqual(controls({...defaults(),mobileAlerts:phone},true).mobileAlerts,phone);
});
test("an alert is extended silently when the next attempt becomes known later",()=>{
  const block={...motion,mode:"level",seconds:0};
  const {step,notifications,set}=setup({geo,mobileAlerts:phone,duration:600,blocks:[block]});
  set(block.id,"true");
  step(0);
  step(600);
  set(block.id,"false");
  assert.equal(step(610).autoAt,1210000);
  assert.equal(notifications[1].data.timeout,598);
  assert.equal(notifications[1].data.alert_once,true);
  step(1208);
  assert.equal(notifications[2].message,"clear_notification");
});
test("iOS clears its own tag after three minutes and never sends an Android pattern",t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  const {step,ctrl,notifications}=setup({mobileAlerts:{...phone,android:[],ios:["notify.mobile_app_test"]}});
  step(1,closed);
  ctrl.reserve("drive","open","test");
  step(2);
  assert.equal(notifications[0].data.push.sound,"default");
  assert.equal(notifications[0].data.vibrationPattern,undefined);
  t.mock.timers.tick(180000);
  assert.equal(notifications[1].message,"clear_notification");
  assert.equal(notifications[1].data.tag,notifications[0].data.tag);
});

test("car switch cancels departure and leaves manual actions and the timer available",()=>{
  for (const id of [carPair,"sensor.place_dom_open_request"]) {
    const {e,event,step,calls}=vehicleScenario(false,undefined,id);
    assert.equal(event(1,"departure").departureAt,16000);
    e.control.carControl=false;
    const row=event(2,"D");
    assert.equal(row.carControl,"off");
    assert.equal(row.departureAt,undefined);
    assert.ok(row.actions.close);
    assert.equal(row.autoAt,7000);
    assert.equal(event(4,"departure").autoAt,7000);
    assert.equal(event(6,"arrival").autoAt,7000);
    step(7);
    assert.deepEqual(calls,["close_cover"]);
    assert.ok(step(17,closed).actions.open);
    assert.deepEqual(calls,["close_cover"]);
  }
});
test("turning car control back on skips an outstanding opening until a fresh event",()=>{
  const {e,event,step,calls}=vehicleScenario(false);
  e.control.carControl=false;
  event(2,"D",closed);
  e.control.carControl=true;
  assert.equal(step(3,closed).carControl,"on");
  assert.deepEqual(calls,[]);
  event(4,"D",closed);
  assert.deepEqual(calls,["open_cover"]);
});
test("car control off ignores unavailable car sensors but keeps a separate tracker active",()=>{
  const {step,request,set,calls}=setup({carControl:false,geo});
  set(geo[0].id,"unavailable");
  request(0,"close",true);
  assert.ok(step(1,closed).actions.open);
  request(1,"open",true);
  step(2,closed);
  assert.deepEqual(calls,["open_cover"]);
});
test("car switch prevents a parked car unlocking the door without disabling manual unlock",()=>{
  const {e,event,calls,ctrl}=vehicleScenario(true);
  e.control.carControl=false;
  const locked={...closed,lock:"locked"};
  const row=event(1,"parkHome",locked);
  assert.equal(row.carControl,"off");
  assert.deepEqual(calls,[]);
  assert.equal(ctrl.reserve(e.id,"open","test").service,"unlock");
});

test("manual recovery after failed cyclic close never assumes a direction", () => {
  const {step,set,ctrl,calls} = setup({cover:null, cycle:"switch.pulse"});
  set("switch.pulse","off");
  step(0, {state:"opening",moving:true});
  step(1);
  step(6);
  const failed = step(90);
  assert.equal(failed.failed,true);
  assert.equal(failed.actions.close,undefined);
  assert.equal(failed.actions.recover?.stepAction,"pulse");
  assert.equal(ctrl.reserve("drive","recover","token").service,"turn_on");
  assert.equal(step(91).actions.recover,undefined);
  assert.equal(step(96,closed).failed,false);
  assert.equal(step(97,closed).actions.recover,undefined);
  assert.deepEqual(calls,["turn_on","create"]);
});
test("manual recovery requires current signals, a stationary gate and clear path",()=>{
  const {step,set,ctrl}=setup({cover:null,cycle:"switch.pulse",autocloseDisabled:true,
    blocks:[{...motion,autoOnly:true,mode:"level"}]});
  set(motion.id,"off");
  for(const signal of ["unknown","unavailable","on"]) {
    set("switch.pulse",signal);
    assert.equal(step(1).actions.recover,undefined);
  }
  set("switch.pulse","off");
  assert.ok(step(2).actions.recover);
  for(const row of [{state:"unknown",closed:null},{pauseUntil:9000},closed,{moving:true,state:"moving"}]){
    assert.equal(step(3,row).actions.recover,undefined);
    assert.throws(()=>ctrl.reserve("drive","recover","token"));
  }
  set(motion.id,"on");
  assert.equal(step(4).actions.recover,undefined);
});

test("Step/Stop restores control after startup away from the closed limit", () => {
  const {step,ctrl,calls,set} = setup({cover:null, cycle:"switch.relay",duration:600});
  const idle={state:"not_closed"};
  const first=step(0,idle);
  assert.equal(first.needsSync,true);
  assert.equal(first.autoAt,null);
  assert.equal(step(601,idle).failed,false);
  assert.deepEqual(calls,[]);
  const pulse=ctrl.reserve("drive","recover","manual");
  assert.equal(pulse.service,"turn_on");
  assert.equal(pulse.service_data.entity_id,"switch.relay");
  assert.equal(pulse.stepAction,"pulse");
  set("switch.relay","on");
  assert.equal(step(602.6,idle).reasons.close,"relayHeld");
  set("switch.relay","off");
  const moving=step(603,{moving:true,state:"moving"});
  assert.ok(moving.actions.stop);
  assert.equal(moving.stepPhase,"stop");
  assert.equal(moving.actions.recover,undefined);
  assert.equal(step(610,closed).stepPhase,"open");
  assert.equal(ctrl.reserve("drive","open","manual").service,"turn_on");
  assert.equal(step(611,opening).actions.stop.service,"turn_on");
  const opened=step(635);
  assert.equal(opened.stepPhase,"close");
  assert.equal(opened.autoAt,1235000);
  step(1235);
  assert.deepEqual(calls,["turn_on"]);
});
test("no relay release means no step, recovery, direction or timer",()=>{
  const {step,set,states} = setup({cover:null,cycle:"switch.relay"});
  for(const signal of [null,"unknown","unavailable","on"]) {
    if(signal) set("switch.relay",signal);
    else states.delete("switch.relay");
    const row=step(5,{state:"not_closed"});
    assert.equal(row.autoAt,null);
    assert.deepEqual(row.actions,{});
    assert.equal(row.reasons.close,signal==="on"?"relayHeld":"cycleOffline");
  }
});
