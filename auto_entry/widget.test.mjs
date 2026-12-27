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
const { card, icon, pulseControl } = await import("./web/widget.js");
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

test("guided contact calibration uses live feedback and never offers stale STOP",()=>{
  const gate={id:"drive",type:"gate",cyclic:true,closed:false,moving:false,
    needsSync:true,state:"not_closed",stepPhase:"pulse",actions:["step","recover"]};
  const idle=render(gate);
  assert.match(idle,/Kalibruj pozycję/);
  assert.match(idle,/data-action="recover" data-confirm=.*Otwórz \/ Stop \/ Zamknij/);
  assert.doesNotMatch(idle,/data-action="close" data-preferred/);
  assert.match(render({...gate,guided:true}),/Obserwuj bramę/);
  const moving=render({...gate,needsSync:false,guided:true,state:"moving",moving:true,
    actions:["step","stop"],stepPhase:"stop"});
  assert.match(moving,/Wykryto ruch/);
  assert.doesNotMatch(moving,/data-phase="stop"/);
  assert.doesNotMatch(moving,/data-confirm=/);
  const done=render({...gate,needsSync:false,guided:true,state:"closed",closed:true,
    actions:["step","open"],stepPhase:"open"});
  assert.match(done,/Kontaktron potwierdził zamknięcie/);
  assert.doesNotMatch(done,/Otwórz \/ Stop \/ Zamknij/);
});

test("calibration starts without actuation, requires confirmation, preserves STOP phase",async t=>{
  const widget=new (elements.values().next().value)();
  widget.render=()=>{};
  const calls=[];
  widget.h={callWS:async msg=>calls.push(msg)};
  widget.view={statuses:[{id:"gate",type:"gate"}]};
  const click=async dataset=>{
    widget.shadowRoot.closest=()=>({dataset});
    widget.shadowRoot.dispatchEvent(new Event("click"));
    await new Promise(resolve=>setImmediate(resolve));
  };
  t.after(()=>{delete globalThis.confirm;});
  await click({guide:"gate"});
  assert.ok(widget.guides.has("gate"));
  globalThis.confirm=()=>false;
  await click({entry:"gate",action:"recover",confirm:"confirm"});
  assert.equal(calls.length,0);
  globalThis.confirm=()=>true;
  await click({entry:"gate",action:"recover",confirm:"confirm"});
  await click({entry:"gate",action:"step",phase:"stop"});
  assert.deepEqual(calls,[
    {type:"auto_entry/command",entry:"gate",action:"recover"},
    {type:"auto_entry/command",entry:"gate",action:"step",expectedStep:"stop"},
  ]);
});

test("door warnings distinguish open leaf from unlocked lock on both surfaces",()=>{
  for (const compact of [false,true]) {
    const draw = (closed,lock,type="door") => card({id:"front",type,closed,lock,
      state:closed===null?"unknown":closed?lock:"opened"},translate("pl"),false,false,compact);
    for(const lock of ["locked","unlocked","open","unknown"]){
      const html=draw(false,lock);
      assert.match(html,/data-door-alert="open"/);
      assert.match(html,/data-door-open="true"/);
      assert.match(html,/Drzwi otwarte/);
      assert.doesNotMatch(html,/data-lock=|niezaryglowane/);
    }
    for(const lock of ["unlocked","open"]){
      const html=draw(true,lock);
      assert.match(html,/data-door-alert="unlocked"/);
      assert.match(html,/data-lock="unlocked".*\s*<circle r="16" fill="#c91d2b"/);
      assert.match(html,/Drzwi zamknięte, ale niezaryglowane/);
      assert.doesNotMatch(html,/Drzwi otwarte/);
    }
    assert.match(draw(null,"unlocked"),/Zamek odryglowany/);
    assert.doesNotMatch(draw(null,"unlocked"),/Drzwi zamknięte/);
    for(const html of [draw(true,"locked"),draw(true,"unknown"),draw(null,"unknown"),
      draw(false,"open","gate"),draw(false,"open","wicket")])
      assert.doesNotMatch(html,/data-door-alert=/);
  }
});

test("cyclic control stays in settings and only appears on a gate card for recovery",()=>{
  const t=translate("pl");
  const button=icon("pulse")+"Otwórz / Stop / Zamknij";
  for(const [state,phase] of [["closed","open"],["opened","close"],["opening","stop"],["partial","close"]]){
    const r={type:"gate",cyclic:true,id:"drive",state,stepPhase:phase,duration:60,actions:["step",phase]};
    for(const compact of [false,true]){
      const html=card(r,t,true,true,compact);
      assert.ok(!html.includes(button));
      assert.equal(html.match(/class="actions"/g).length,1);
      const lost=card({...r,state:"not_closed",needsSync:true,actions:["recover"],stepPhase:"pulse"},t,true,true,compact);
      assert.ok(lost.includes(button));
    }
    const settings=pulseControl(r,t);
    assert.ok(settings.includes(button));
    assert.ok(settings.includes('data-phase="'+phase+'"'));
    assert.equal(settings.includes("data-confirm"),phase!=="stop");
    assert.match(pulseControl({...r,actions:[]},t),/disabled/);
    assert.equal(pulseControl({...r,cyclic:false},t),"");
  }
});

test("camera mode is local, scoped by user and entrance, and defaults to live",t=>{
  const storage=new Map();
  globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
  t.after(()=>delete globalThis.localStorage);
  const Widget=elements.get("auto-entry-zone");
  const create=id=>{const w=new Widget();w.h={user:{id}};return w};
  const w=create("user");
  assert.equal(w.cameraMode("drive"),"live");
  w.setCameraMode("drive","slow");
  assert.equal(create("user").cameraMode("drive"),"slow");
  assert.equal(create("other").cameraMode("drive"),"live");
  assert.equal(w.cameraMode("door"),"live");
  storage.clear();
  assert.equal(create("user").cameraMode("drive"),"live");
});
test("camera preview is idle before opening and closes when access is revoked",t=>{
  globalThis.window={matchMedia:()=>({matches:true})};
  t.after(()=>delete globalThis.window);
  const Widget=elements.get("auto-entry-zone");
  const w=new Widget();
  w.localName="auto-entry-zone";
  w.content={querySelectorAll:()=>[]};
  const row={id:"drive",type:"gate",cameras:["camera.one","camera.two"]};
  w.view={connected:true,statuses:[row]};
  w.h={states:{}};
  w.setConfig({entry:"drive"});
  assert.match(w.content.innerHTML,/data-camera="drive"/);
  assert.doesNotMatch(w.content.innerHTML,/<img|<ha-camera-stream/);
  let removed=false;
  w.preview={entry:"drive",cameras:[...row.cameras],observer:{disconnect(){}},
    element:{remove(){removed=true}},feeds:[]};
  row.cameras.pop();
  w.render();
  assert.equal(removed,true);
  assert.equal(w.preview,null);
});
test("a slow camera has one request at most, aborted on close",async()=>{
  const Widget=elements.get("auto-entry-zone");
  const w=new Widget();
  let requests=0,finish,signal;
  w.h={fetchWithAuth:async(path,opts)=>{
    assert.equal(path,"/api/camera_proxy/camera.one");
    requests++;signal=opts.signal;
    return new Promise(resolve=>{finish=resolve});
  }};
  const feed={id:"camera.one"};
  const preview=w.preview={feeds:[feed],element:{remove(){}},observer:{disconnect(){}}};
  const pending=w.updateStill(preview,feed,translate("pl"));
  await w.updateStill(preview,feed,translate("pl"));
  assert.equal(requests,1);
  w.closePreview();
  assert.ok(signal.aborted);
  finish(new Response(new Blob(["mock"],{type:"image/jpeg"})));
  await pending;
  assert.equal(feed.url,undefined);
});
