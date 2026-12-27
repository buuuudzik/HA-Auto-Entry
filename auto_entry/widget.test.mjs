import test from "node:test";
import assert from "node:assert/strict";
import { translate } from "./web/locale.js";

const elements = new Map();
globalThis.HTMLElement = class {
  attachShadow() {
    this.shadowRoot = new EventTarget();
  }
};
globalThis.customElements = {
  define(name, klass) {
    elements.set(name, klass);
  },
};
const { card, icon } = await import("./web/widget.js");
const render = (row) => card({ duration: 60, ...row }, translate("pl"));

test("door leaf displays only confirmed lock states on closed doors", () => {
  for (const lock of ["locked", "unlocked", "open"]) {
    const row = { type: "door", closed: true, lock };
    assert.ok(
      render(row).includes(
        'data-lock="' + (lock === "locked" ? lock : "unlocked") + '"',
      ),
    );
    const opened = render({ ...row, closed: false, state: "opened" });
    assert.ok(
      !opened.includes("data-lock") &&
        !opened.includes(icon("lock")) &&
        !opened.includes(icon("unlock")),
    );
  }
  assert.doesNotMatch(
    render({ type: "door", closed: true, lock: "unknown" }),
    /data-lock/,
  );
});

test("beacon follows lamp independently of gate movement", () => {
  const gate = { type: "gate", moving: true };
  assert.doesNotMatch(render(gate), /Lampka ruchu/);
  assert.match(render({ ...gate, lamp: "off" }), /Lampka ruchu · Wył/);
  assert.match(
    render({ ...gate, moving: false, lamp: "lit" }),
    /Lampka ruchu · Wł/,
  );
  assert.match(render({ ...gate, lamp: "unknown" }), /Lampka ruchu · [^?]+/);
});

test("motion and timer explanation appear on the affected card only", () => {
  const detection = { motion: true, phase: "level", timer: "paused" };
  const row = { type: "wicket", autoBlocked: true };
  assert.match(render({ ...row, detection }), /Wykryto ruch/);
  assert.match(render({ ...row, detection }), /do ustania ruchu/);
  assert.doesNotMatch(render(row), /Wykryto ruch/);
  assert.match(
    render({
      ...row,
      detection: { ...detection, phase: "pulse", timer: "reset" },
    }),
    /zresetowane/,
  );
});

test("unlock feedback distinguishes service acceptance from physical state", async () => {
  const { lockResult, commandProblem, execute } =
    await import("./web/widget.js");
  const unlockResult = (state, expired) =>
    lockResult(state, expired, "open", "locked");
  assert.equal(lockResult("unlocked", true, "open", "unlocked"), "noUnlock");
  assert.equal(lockResult("locked", false, "close", "unlocked"), "locked");
  const calls = [];
  const btn = { dataset: { entry: "door", action: "open" } };
  await execute({ callWS: async (msg) => calls.push(msg) }, btn);
  assert.deepEqual(calls, [
    { type: "auto_entry/command", entry: "door", action: "open" },
  ]);
  assert.equal(unlockResult("locked", false), "waitingLock");
  assert.equal(unlockResult("locked", true), "noUnlock");
  assert.equal(unlockResult("unknown", true), "noUnlock");
  assert.equal(unlockResult("jammed", false), "jammed");
  assert.equal(unlockResult("unlocked", false), "unlocked");
  assert.equal(commandProblem({ code: "unauthorized" }), "denied");
  assert.equal(commandProblem({ code: "service_failed" }), "serviceFailed");
  assert.match(
    render({ type: "door", feedback: { message: "noUnlock", failure: true } }),
    /role="status" class="note alert">.*Brak potwierdzenia odryglowania/,
  );
});

test("status only changes button emphasis on configured cards", () => {
  for (const type of ["door", "gate", "wicket"]) {
    const html = render({ type, id: "entry", actions: [], state: "unknown" });
    assert.doesNotMatch(html, /<button[^>]*disabled/);
    assert.equal(html.match(/data-action=/g).length, type === "gate" ? 3 : 2);
  }
});

test("a click inside a shadow root sends exactly one command despite stale status", async () => {
  for (const Card of elements.values()) {
    const element = new Card();
    element.render = () => {};
    const calls = [];
    element.h = { callWS: async (msg) => calls.push(msg) };
    element.view = {
      statuses: [{ id: "door", type: "door", lock: "unknown", actions: [] }],
    };
    element.shadowRoot.closest = () => ({
      dataset: { entry: "door", action: "open" },
    });
    element.shadowRoot.dispatchEvent(new Event("click"));
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(calls, [
      { type: "auto_entry/command", entry: "door", action: "open" },
    ]);
    assert.equal(element.feedback.get("door").message, "waitingLock");
  }
});

test("one suggested action at most, even if HA offers every command", () => {
  for (const [type, state, expected] of [
    ["door", "locked", "open"],
    ["door", "unlocked", "close"],
    ["door", "jammed", null],
    ["door", "unknown", null],
    ["wicket", "unlocking", null],
    ["gate", "closed", "open"],
    ["gate", "opened", "close"],
    ["gate", "partial", "close"],
    ["gate", "opening", "stop"],
    ["gate", "closing", "stop"],
    ["gate", "unknown", null],
  ]) {
    const html = render({
      type,
      state,
      lock: state,
      id: "entry",
      actions: ["open", "close", "stop"],
    });
    const preferred = [
      ...html.matchAll(/data-action="(\w+)" data-preferred/g),
    ].map((m) => m[1]);
    assert.deepEqual(preferred, expected ? [expected] : []);
    assert.doesNotMatch(html, /<button[^>]*disabled/);
  }
});

test("active motion draws the walking figure and badge only until detection ends", () => {
  for (const type of ["door", "gate"]) {
    const row = { type, detection: { phase: "pulse", motion: true } };
    assert.match(render(row), /class="walker"/);
    assert.match(render(row), /class="tag motion".*Wykryto ruch/s);
    row.detection.phase = "tail";
    assert.doesNotMatch(render(row), /class="walker"|Wykryto ruch/);
  }
});

test("admin can pause and resume each card, others see the deadline", () => {
  for (const type of ["door","gate"]) {
    const row = {type,id:type,duration:60};
    assert.match(card(row,translate("pl"),true),/data-pause="true"/);
    assert.match(card(row,translate("pl"),true),/data-pause="today"/);
    row.pauseUntil=Date.now()+3600000;
    assert.match(card(row,translate("pl"),true),/data-pause="false">Wznów/);
    assert.match(render(row),/Pauza do/);
    assert.doesNotMatch(render(row), /data-action="[^"]+" (?!disabled)/);
    assert.doesNotMatch(render(row),/data-pause=/);
  }
});

test("version footer requires a boolean opt-in on both dashboard cards", t => {
  t.after(() => { delete globalThis.window; });
  globalThis.window = {matchMedia:()=>({matches:true})};
  for (const [name,Card] of elements) {
    const widget=new Card();
    widget.content={querySelectorAll:()=>[]};
    widget.localName=name;
    widget.h={states:{}};
    widget.view={connected:true,version:"integration-test",statuses:[
      {type:"gate",id:"drive",state:"opening",moving:true,percent:80,visualTarget:70},
    ]};
    for (const show_version of [undefined,false,"true",1,true]) {
      widget.setConfig({entry:"drive",show_version});
      assert.equal(widget.content.innerHTML.includes("integration-test"),show_version===true);
      assert.match(widget.content.innerHTML,/data-target="70"/);
    }
  }
});

test("dashboard card hides the status line and shows only intermediate gate percent",()=>{
  const compact=(row)=>card({duration:60,...row},translate("pl"),false,false,true);
  for (const percent of [0,100,null]) {
    const html=compact({id:"g",type:"gate",state:"closed",closed:true,percent});
    assert.doesNotMatch(html,/class="metric"|class="bar"|data-percent/);
  }
  assert.match(compact({id:"g",type:"gate",state:"opening",moving:true,percent:42}),/<span class="percent" data-percent>42%<\/span>/);
  assert.doesNotMatch(compact({id:"d",type:"door",closed:true,lock:"locked"}),/Zamek ·/);
  assert.match(render({id:"g",type:"gate",state:"closed",closed:true,percent:100}),/class="metric"/);
});

test("the car control badge is a bare label and appears only when enabled", () => {
  for (const type of ["gate", "door"]) {
    for (const compact of [false, true]) {
      for (const carControl of ["on", "off", "unconfigured", undefined]) {
        const html = card({ id: "front", type, duration: 600, carControl }, translate("pl"), false, false, compact);
        if (carControl === "on") assert.match(html, /Sterowanie autem<\/span>/);
        else assert.doesNotMatch(html, /Sterowanie autem/);
        assert.match(html, /Autozamykanie/);
        assert.doesNotMatch(html, /data-settings=/);
      }
    }
  }
});

test("recovery requires server permission and a confirmation on both surfaces",()=>{
  const gate={id:"drive",type:"gate",state:"opened",closed:false,failed:true};
  for(const actions of [["recover"],{recover:{stepAction:"pulse"}}]){
    const html=render({...gate,actions});
    assert.match(html,/data-action="recover" data-confirm=.*Wysłać jeden impuls/);
    assert.doesNotMatch(html,/data-action="close" data-preferred/);
  }
  assert.doesNotMatch(render({...gate,actions:["step"]}),/data-action="recover"/);
});
