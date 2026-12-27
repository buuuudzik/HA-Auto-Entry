import { weekEditor } from "./week.js";
import { setupJourneys, readSource } from "./journey.js";
import { paint, execute, cameraChoices, pulseControl, commandProblem, card, cardCss, icon, esc } from "./widget.js";
import { languages, translate } from "./locale.js";
const $ = (q) => document.querySelector(q),
  dialog = $("dialog");
document.head.appendChild(document.createElement("style")).textContent =
  cardCss;
let data,
  t,
  settings = false,
  previous = "",
  busy = false,
  notice;
function warn(err) {
  console.error(err);
  $("#notice").textContent = t?.("error") ?? "AutoEntry · Offline";
  clearTimeout(notice);
  notice = setTimeout(() => ($("#notice").textContent = ""), 4500);
}
async function request(path = "status", method = "GET", body) {
  const res = await fetch("api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const value = await res.json();
  if (!res.ok) throw Error(value.error);
  return value;
}
const options = (list, selected) =>
  Object.entries(list)
    .map(
      ([v, label]) =>
        `<option value="${v}" ${selected === v ? "selected" : ""}>${label}</option>`,
    )
    .join("");
const demo = () => [
  {
    type: "gate",
    state: "opening",
    name: t("gate"),
    percent: 62,
    moving: true,
    lamp: "lit",
    duration: 60,
  },
  {
    type: "door",
    state: "locked",
    closed: true,
    lock: "locked",
    duration: 60,
    name: t("door"),
  },
  {
    type: "wicket",
    state: "opened",
    closed: false,
    lock: "unlocked",
    duration: 60,
    autoBlocked: true,
    detection: { motion: true, phase: "level", timer: "paused" },
    name: t("wicket"),
  },
];
let loadingLogs = false;
async function showLogs() {
  if (!$("#logs").open || loadingLogs || !t) return;
  loadingLogs = true;
  const output = $("#logs pre");
  try {
    const events = await request("logs");
    const content = events.map(({ time, id, event, ...fields }) => {
      const date = new Date(time).toLocaleString(document.documentElement.lang);
      const label = event === "GeoTrigger.unassigned" ? "GeoTrigger · " + t("unassigned") : event;
      const details = Object.entries(fields)
        .filter(([, value]) => value != null && (!Array.isArray(value) || value.length))
        .map(([key, value]) => key + "=" + (typeof value === "object" ? JSON.stringify(value) : value))
        .join("  ");
      return date + "  " + id + "  " + label + "\n" + details;
    }).join("\n\n");
    if (output.textContent !== content) output.textContent = content;
  } catch {
    output.textContent = t("offline");
  } finally {
    loadingLogs = false;
  }
}
$("#logs").ontoggle = showLogs;
setInterval(showLogs, 2000);
function render() {
  const c = data.config;
  let detected = navigator.language;
  try {
    detected =
      window.parent.document.querySelector("home-assistant")?.hass?.language ||
      detected;
  } catch {}
  const lang = c.language === "auto" ? detected : c.language;
  document.documentElement.lang = lang;
  t = translate(lang);
  $("#logs summary").textContent = t("logs");
  $("header").innerHTML =
    `<nav><strong>${icon("gate")} AutoEntry</strong><span class="live ${data.connected ? "online" : ""}">● ${t(data.connected ? "online" : "offline")}</span><button id="switch">${icon(settings ? "gate" : "settings")}${t(settings ? "entries" : "settings")}</button></nav>`;
  $("#switch").onclick = () => {
    settings = !settings;
    render();
  };
  if (settings) return preferences();
  $("main").innerHTML =
    `<div class="title"><h1>${t("entries")} <small>${c.entries.length}</small></h1><button id="add" class="primary">${icon("add")}${t("add")}</button></div><label class="inline master"><input id="master" type="checkbox" ${c.disabled ? "checked" : ""}>AutoEntry · ${t("disabled")}</label><div id="list" class="grid"></div>`;
  $("#master").onchange = (event) =>
    save({ ...c, disabled: event.target.checked });
  $("#add").onclick = () => edit();
  previous = "";
  list();
}
const guides = new Set();
function list() {
  const key =
    JSON.stringify(data.statuses) +
    (data.statuses.some((r) => r.autoAt) ? Math.floor(Date.now() / 1000) : "");
  if (key === previous) return;
  previous = key;
  const empty = !data.statuses.length;
  paint(
    $("#list"),
    (empty ? `<div class="wide">${t("empty")} · ${t("demo")}</div>` : "") +
      (empty ? demo() : data.statuses)
        .map(
          (r, i) =>
            `<article>${card({...r,guided:guides.has(r.id)}, t, false, !empty && data.connected)}${empty ? "" : `<footer><small>${t(r.type)}</small><button data-index="${i}">${icon("edit")}${t("edit")}</button></footer>`}</article>`,
        )
        .join(""),
  );
  for (const btn of document.querySelectorAll("[data-guide]"))
    btn.onclick = () => {
      const id = btn.dataset.guide;
      if (!guides.delete(id)) guides.add(id);
      previous = "";
      list();
    };
  for (const btn of document.querySelectorAll("[data-pause]"))
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        await request("pause", "POST", {entry: btn.dataset.entry, pause: btn.dataset.pause === "today" ? "today" : btn.dataset.pause === "true"});
        await poll();
      } catch (err) {
        btn.disabled = false;
        warn(err);
      }
    };
  for (const btn of document.querySelectorAll("#list [data-action]"))
    btn.onclick = () => sendAction(btn);
  for (const btn of document.querySelectorAll("[data-index]"))
    btn.onclick = () => edit(data.config.entries[btn.dataset.index]);
}
async function sendAction(btn, note) {
  try {
    if (btn.dataset.confirm && !confirm(btn.dataset.confirm)) return;
    await execute(
      window.parent.document.querySelector("home-assistant").hass,
      btn,
    );
    if (note) note.textContent = t("sent");
  } catch (err) {
    if (note) note.textContent = t(commandProblem(err));
    else {
      warn(err);
      $("#notice").textContent = t(commandProblem(err));
    }
  }
}
async function save(config) {
  if (busy) return;
  busy = true;
  try {
    data = await request("config", "PUT", {
      ...config,
      revision: data.revision,
    });
    dialog.close();
    render();
  } catch (e) {
    warn(e);
    if (dialog.open) $("#issue").textContent = t("error");
  } finally {
    busy = false;
  }
}
function mobileEditor(control, type) {
  const box = $("#mobile-alerts");
  const cfg = control.mobileAlerts ?? {
    enabled:false, close:false, start:type==="gate"?"motion":"request",
    success:true, failure:true, seconds:45, sources:["geo","manual","schedule"],
    android:[], ios:[],
  };
  const toggle = (id,label,on) =>
    `<label class="inline"><input type="checkbox" id="ma-${id}" ${on?"checked":""}>${label}</label>`;
  const sourceNames = {geo:"GeoTrigger",manual:t("alertManual"),schedule:t("week")};
  let services=[];
  try {
    services=Object.keys(window.parent.document.querySelector("home-assistant")?.hass?.services?.notify ?? {})
      .filter(id=>id.startsWith("mobile_app_")).map(id=>"notify."+id);
  } catch {}
  box.innerHTML=`<summary>${t("alertTitle")} <small></small></summary>
    <div class="mobile-panel">
      ${toggle("open",t("alertOpen"),cfg.enabled)}
      <div id="ma-stages">
        <label>${t("alertStart")}<select id="ma-start">${options({motion:t("alertMotion"),request:t("alertRequest"),off:t("off")},cfg.start)}</select></label>
        ${toggle("success",t("alertSuccess"),cfg.success)}
        ${toggle("failure",t("alertUnconfirmed"),cfg.failure)}
        <strong>${t("alertSources")}</strong>
        ${Object.entries(sourceNames).map(([id,label])=>toggle(id,label,cfg.sources.includes(id))).join("")}
      </div>
      ${toggle("close",t("alertClose"),cfg.close)}
      <div id="ma-phones">
        <label>${t("alertTimeout")}<input type="number" id="ma-seconds" min="1" max="86400" required value="${cfg.seconds}"></label>
        <datalist id="ma-services">${services.map(id=>`<option value="${esc(id)}"></option>`).join("")}</datalist>
        ${["android","ios"].map((id,i)=>`<label>${i?"iOS":"Android"}<input list="ma-services" id="ma-${id}" value="${esc(cfg[id].join(", "))}" placeholder="notify.mobile_app_…"></label>`).join("")}
        <small>${t("alertPhones")}</small>
        <small>${t("alertPatterns")}</small>
      </div>
    </div>`;
  const get=id=>$("#ma-"+id);
  const on=id=>get(id).checked;
  const phones=id=>get(id).value.split(/[,\s]+/).filter(Boolean);
  function sync() {
    const active=on("open")||on("close");
    box.querySelector("summary small").textContent=active?t("on"):t("off");
    get("stages").hidden=!on("open");
    get("phones").hidden=!active;
    get("seconds").disabled=!active;
  }
  box.addEventListener("change",sync);
  sync();
  return () => {
    const enabled=on("open"), close=on("close");
    if (!enabled && !close && !control.mobileAlerts) return;
    const android=phones("android"), ios=phones("ios");
    const start=get("start").value, success=on("success"), failure=on("failure");
    const sources=Object.keys(sourceNames).filter(on);
    if (((enabled || close) && !(android.length+ios.length)) ||
        [...android,...ios].some(id=>!/^notify\.mobile_app_[a-z0-9_]+$/.test(id)) ||
        android.some(id=>ios.includes(id)) || (enabled && (!sources.length || (start==="off" && !success && !failure)))) {
      box.open=true;
      $("#issue").textContent=t("alertCheck");
      box.scrollIntoView({block:"nearest"});
      return null;
    }
    return {enabled,close,android,ios,start,success,failure,sources,
      seconds:get("seconds").disabled?cfg.seconds:get("seconds").valueAsNumber};
  };
}
function edit(entry) {
  const e = entry ?? { type: "gate", closedWhen: "off" };
  const input = (key, kind = "text", extra = "") =>
    `<label>${t(key)}<input name="${key}" type="${kind}" value="${esc(e[key])}" ${extra}></label>`;
  const entity = (k) =>
    input(
      k,
      "text",
      `required list="${k === "lock" ? "locks" : "all"}" autocomplete="off" pattern="[a-z][a-z0-9_]*[.][a-z0-9_]+"`,
    );
  const choices = (keys) =>
    keys.map((id) => `<option value="${esc(id)}"></option>`).join("");
  const control = e.control ?? {
    disabled: true,
    autocloseDisabled: true,
    duration: 60,
    blocks: [],
    notify: [],
    geo: [],
  };
  const check = (name, key) =>
    `<label class="inline"><input name="${name}" type="checkbox" ${control[name] ? "checked" : ""}>${t(key)}</label>`;
  const pairs = [
    ...new Set([
      ...control.geo.map((g) => g.id),
      ...data.entities.filter(
        (id) =>
          /^sensor\..+_open_request$/.test(id) &&
          data.entities.includes(
            id.replace(/_open_request$/, "_close_request"),
          ),
      ),
    ]),
  ];
  const measured = data.statuses.find((r) => r.id === e.id)?.learned;
  dialog.innerHTML = `<form class="entry-editor"><div class="editor-head"><h2 id="editor-title">${t(entry ? "edit" : "add")}${entry ? " · " + esc(e.name) : ""}</h2><div class="types">${["gate", "door", "wicket"].map((k) => `<label><input type="radio" name="type" value="${k}" ${e.type === k ? "checked" : ""}>${icon(k)}${t(k)}</label>`).join("")}</div>
 </div><div class="editor-body">
 ${input("name", "text", "required maxlength=80")}
 <datalist id="all">${choices(data.entities)}</datalist><datalist id="locks">${choices(data.entities.filter((id) => id.startsWith("lock.")))}</datalist>
 ${cameraChoices(data.entities, e.cameras ?? [], t)}
 ${entity("contact")}<label>${t("closedWhen")}<select name="closedWhen">${options(Object.fromEntries(["off", "on", "open", "closed", "true", "false", "0", "1"].map((k) => [k, k])), e.closedWhen)}</select></label>
 <fieldset id="gate">${entity("lamp")}<div class="times">${["openSeconds", "closeSeconds"].map((k) => input(k, "number", `min="1" max="3600" step="any" placeholder="${t("auto")}"`)).join("")}</div>
 <small>${t("hint")}</small>${measured?.open ? `<strong>${t("learned")} ↑ ${measured.open.toFixed(1)} s ↓ ${measured.close.toFixed(1)} s</strong><label class="inline"><input type="checkbox" id="reset">${t("reset")}</label>` : ""}</fieldset>
 <fieldset id="outputs"><small>${t("pulse")}</small><div class="times">${["cycle", "cover", "open", "stop", "close"].map((k) => `<label>${t(k)}<input name="${k}" list="${k === "cover" ? "covers" : "pulses"}" value="${esc(control[k])}">${k === "cycle" ? `<small>${t("cycleHint")}</small>` : ""}</label>`).join("")}</div>
 <div id="pulse-settings" hidden><div class="ae"></div><small role="status"></small></div>
 <button type="button" id="use-cycle" hidden>${icon("gate")}${t("useCycle")}</button>
 <datalist id="covers">${choices(data.entities.filter((id) => id.startsWith("cover.")))}</datalist><datalist id="pulses">${choices(data.entities.filter((id) => /^(button|input_button|switch)\./.test(id) && !id.includes(".auto_entry_")))}</datalist></fieldset>
 <fieldset id="lock">${entity("lock")}</fieldset>
 <fieldset class="automation"><legend>${t("control")}</legend>
 ${check("disabled", "disabled")}${check("autocloseDisabled", "autoclose_disabled")}
 <label>${t("duration")}<input type="number" name="duration" required min="1" max="86400" value="${control.duration}"></label>
 <details id="week"></details>
 <b>${t("blocks")}</b><datalist id="truth">${choices(["on", "off", "true", "false", "home", "not_home", "open", "closed"])}</datalist><div id="rules"></div>
 <button type="button" id="add-rule">${icon("add")}${t("signal")}</button>
 <details id="mobile-alerts"></details>
 <label>${t("notify")}<input name="notify" value="${esc(control.notify.join(", "))}" placeholder="notify.mobile_app_…, notify.…"></label>
 <b>GeoTrigger</b>
 <label class="inline"><input name="carControl" type="checkbox" ${control.carControl !== false ? "checked" : ""}>${icon("car")}${t("carControl")}</label>
 <small>${t("carHint")}</small>
 ${pairs.length ? `<div class="geo-help" id="geo-help">
   <div>${t("geoChoice")}</div>
   <div><strong>${t("off")}</strong> ${t("geoOffHint")}</div>
   <div><strong>${t("open")} + ${t("close")}</strong> ${t("geoBothHint")}</div>
   <div><strong>${t("close")}</strong> ${t("geoCloseHint")}</div>
   <div>${t("geoLockHint")}</div>
 </div>` : ""}
 ${
   pairs
     .map((id) => {
       const g = control.geo.find((g) => g.id === id);
       const source = id.slice(7, -13);
       const device = /^(car|tracker)_(.+)_place_(.+)$/.exec(source);
       const name = device
         ? [t(device[1] === "car" ? "geoCar" : "geoTracker"), device[2], device[3]].join(" · ")
         : source.startsWith("place_") ? t("geoPlace") + " · " + source.slice(6) : "";
       const heading = name
         ? `${esc(name.replaceAll("_", " "))}<small>${esc(source)}</small>`
         : esc(source);
       return `<label class="geo-source">${heading}<select aria-describedby="geo-help" data-geo="${esc(id)}">${options({ none: t("off"), both: t("open") + " + " + t("close"), close: t("close") }, !g ? "none" : g.disabled ? "close" : "both")}</select></label>`;
     })
     .join("") || "<small>" + t("missing") + "</small>"
 }
 </fieldset>
 ${entry ? `<code>select.auto_entry_${e.id}_command<br>sensor.auto_entry_${e.id}_status<br>${e.type === "gate" ? "sensor.auto_entry_" + e.id + "_percent_closed<br>" : ""}sensor.auto_entry_${e.id}_error<br>sensor.auto_entry_${e.id}_info<br>sensor.auto_entry_${e.id}_autoclose_at<br>type: custom:auto-entry-zone<br>entry: ${e.id}</code>` : ""}
 </div><div class="editor-foot"><div id="issue" role="alert"></div><div class="buttons">${entry ? `<button id="remove" type="button">${t("remove")}</button>` : ""}<button id="cancel" type="button">${t("cancel")}</button><button class="primary">${t("save")}</button></div></div></form>`;
  const form = $("form");
  const readMobile = mobileEditor(control,e.type);
  const readWeek = weekEditor($("#week"), e, data.config.entries, t, esc);
  function addRule(rule) {
    const box = document.createElement("section");
    box.className = "rule";
    $("#rules").append(box);
    let saved = rule;
    const value = (key) => box.querySelector("." + key);
    box.readRule = () => saved && !box.querySelector("fieldset") ? saved : {
      id: value("source").value.trim(),
      mode: value("mode").value,
      value: value("value").value || "on",
      seconds: value("seconds").valueAsNumber,
      autoOnly: value("only").checked,
      inversed: value("inverse").checked,
    };
    function collapse(focus = false) {
      if (!saved) return box.remove();
      const pulse = saved.mode === "pulse";
      const summary = [
        t(pulse ? "impulse" : "level"),
        saved.id.startsWith("event.") ? (saved.inversed ? t("inverted") : "") :
          (saved.inversed ? "≠ " : "") + saved.value,
        saved.seconds ? saved.seconds + " s" : "",
        t(saved.autoOnly ? "onlyAuto" : "allClosing"),
      ].filter(Boolean).join(" · ");
      box.innerHTML = `<div class="rule-summary">
        <div><strong>${esc(saved.id).replaceAll("_", "_<wbr>")}</strong><small>${esc(summary)}</small></div>
        <button type="button" title="${t("edit")}" aria-label="${t("edit")} · ${esc(saved.id)}">${icon("edit")}<span>${t("edit")}</span></button>
      </div>`;
      const edit = value("rule-summary").querySelector("button");
      edit.onclick = () => expand(saved);
      if (focus) edit.focus({ preventScroll: true });
    }
    function expand(rule = { mode: "level", value: "on", seconds: 0, autoOnly: true }) {
      box.innerHTML = `<fieldset><label>${t("signal")}<input class="source" required maxlength="255" pattern="[a-z][a-z0-9_]*[.][a-z0-9_]+" list="all" placeholder="binary_sensor.motion · event.domofon_motion" value="${esc(rule.id)}"></label>
      <div class="times"><label>${t("mode")}<select class="mode">${options({ level: t("level"), pulse: t("impulse") }, rule.mode)}</select></label>
      <label>${t("activeValue")}<input class="value" required value="${esc(rule.value)}" list="truth"></label></div>
      <label><span></span><input type="number" class="seconds" max="86400" required value="${rule.seconds}"></label>
      <label class="inline"><input type="checkbox" class="inverse" ${rule.inversed ? "checked" : ""}>${t("inverse")}</label>
      <small></small>
      <label class="inline"><input type="checkbox" class="only" ${rule.autoOnly ? "checked" : ""}>${t("autoOnly")}</label>
      <div class="rule-actions">
        ${saved ? `<button type="button" class="delete-rule">${icon("remove")}${t("remove")}</button>` : ""}
        <button type="button" class="undo-rule">${t("cancel")}</button>
        <button type="button" class="primary done-rule">${t("done")}</button>
      </div></fieldset>`;
      const get = (sel) => box.querySelector(sel);
      const mode = get(".mode"),
        source = get(".source"),
        seconds = get(".seconds");
      function update(reset) {
        const event = source.value.startsWith("event.");
        if (event) mode.value = "pulse";
        mode.disabled = event;
        get(".value").disabled = event;
        get(".value").closest("label").hidden = event;
        const pulse = mode.value === "pulse";
        seconds.min = pulse ? 1 : 0;
        if (
          reset &&
          (!seconds.value || Number(seconds.value) < Number(seconds.min))
        )
          seconds.value = seconds.min;
        get("span").textContent = t(pulse ? "validFor" : "holdFor");
        const inverse = get(".inverse").checked;
        get("small").textContent = event
          ? t(inverse ? "eventInverse" : "eventHelp")
          : [
              inverse ? t("inverseHelp") : "",
              t(pulse ? "pulseHelp" : "levelHelp"),
            ]
              .filter(Boolean)
              .join(" ");
      }
      get(".inverse").onchange = () => update(false);
      source.oninput = () => update(source.value.startsWith("event."));
      mode.onchange = () => update(true);
      if (saved) get(".delete-rule").onclick = () => box.remove();
      get(".undo-rule").onclick = () => collapse(true);
      get(".done-rule").onclick = () => {
        for (const field of box.querySelectorAll("input,select"))
          if (!field.reportValidity()) return;
        saved = box.readRule();
        collapse(true);
      };
      update(false);
      source.focus();
    }
    if (saved) collapse();
    else expand();
  }
  $("#add-rule").onclick = () => addRule();
  for (const rule of control.blocks) addRule(rule);
  let lastGate;
  function change() {
    const gate = form.elements.type.value === "gate";
    if (lastGate !== gate) {
      if (!control.mobileAlerts && lastGate !== undefined)
        $("#ma-start").value = gate ? "motion" : "request";
      for (const section of form.querySelectorAll(".journey")) section.remove();
      setupJourneys(form, gate === (e.type === "gate") ? control.geo : [], gate, t);
      lastGate = gate;
    }
    $("#gate").hidden = $("#gate").disabled = !gate;
    $("#outputs").hidden = $("#outputs").disabled = !gate;
    $("#lock").hidden = $("#lock").disabled = gate;
    syncCycle();
  }
  function syncCycle() {
    const val = (k) => form.elements.namedItem(k).value.trim();
    const slot = $("#pulse-settings");
    const saved = entry?.control?.cycle;
    const live = data.connected && saved && val("cycle") === saved &&
      data.statuses.find(r => r.id === entry.id);
    const html = pulseControl(live, t);
    slot.hidden = !html;
    if (slot.contentKey !== html) {
      slot.contentKey = html;
      slot.querySelector(".ae").innerHTML = html;
      const btn = slot.querySelector("button");
      if (btn) btn.onclick = () => sendAction(btn, slot.querySelector("small"));
    }
    $("#use-cycle").hidden =
      !val("open") ||
      !!val("cover") ||
      !!val("cycle") ||
      !!val("close") ||
      !!val("stop");
  }
  dialog.refreshPulse = syncCycle;
  $("#outputs").oninput = syncCycle;
  $("#use-cycle").onclick = () => {
    form.elements.namedItem("cycle").value =
      form.elements.namedItem("open").value;
    form.elements.namedItem("open").value = "";
    syncCycle();
  };
  form.onchange = change;
  change();
  $("#cancel").onclick = () => dialog.close();
  const config = data.config,
    others = config.entries.filter((row) => row.id !== e.id);
  if (entry)
    $("#remove").onclick = () => {
      if (confirm(t("remove") + " · " + entry.name + "?"))
        save({ ...config, entries: others });
    };
  form.onsubmit = (event) => {
    event.preventDefault();
    const row = Object.fromEntries(new FormData(form));
    row.cameras = [...form.querySelectorAll("[data-camera-id]:checked")].map(el => el.dataset.cameraId);
    const list = (k) => row[k].split(/[,\s]+/).filter(Boolean);
    const mobileAlerts = readMobile();
    if (mobileAlerts === null) return;
    row.control = {
      mobileAlerts,
      disabled: !!row.disabled,
      autocloseDisabled: !!row.autocloseDisabled,
      carControl: !!row.carControl,
      duration: Number(row.duration),
      week: readWeek(),
      blocks: [...form.querySelectorAll(".rule")].map(box => box.readRule()),
      notify: list("notify"),
      geo: [...form.querySelectorAll("[data-geo]")]
        .filter((el) => el.value !== "none")
        .map(readSource),
    };
    for (const k of ["cover", "cycle", "open", "close", "stop"])
      if (row[k]) row.control[k] = row[k].trim();
    for (const k of ["openSeconds", "closeSeconds"])
      if (k in row) row[k] = row[k] ? Number(row[k]) : null;
    if (!row.name.trim() || row.contact === (row.lamp ?? row.lock)) {
      $("#issue").textContent = t("error");
      return;
    }
    const base =
      row.name
        .toLowerCase()
        .replaceAll("ł", "l")
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 48) || row.type;
    row.id = e.id ?? base;
    for (let n = 2; others.some((r) => r.id === row.id); n++)
      row.id = base + "_" + n;
    const reset = $("#reset")?.checked
      ? {
          measurements: Object.fromEntries(
            data.statuses
              .filter((r) => r.id !== e.id && r.learned?.open)
              .map((r) => [r.id, r.learned]),
          ),
        }
      : {};
    save({
      ...config,
      ...reset,
      entries: entry
        ? config.entries.map((r) => (r.id === e.id ? row : r))
        : [...others, row],
    });
  };
  dialog.setAttribute("aria-labelledby","editor-title");
  dialog.showModal();
}
function preferences() {
  const c = data.config;
  const measurements = Object.fromEntries(
    data.statuses.filter((r) => r.learned?.open).map((r) => [r.id, r.learned]),
  );
  $("main").innerHTML =
    `<h1>${t("settings")}</h1><div class="prefs"><article><label>${t("language")}<select id="lang">${options({ auto: t("auto"), ...languages }, c.language)}</select></label>
 <label class="inline"><input id="admin" type="checkbox" ${c.widgetsAdminOnly ? "checked" : ""}>${t("admin")}</label>
 <a download="AutoEntry.json" href="data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify({ ...c, measurements }, null, 2))}">↓ ${t("backup")}</a>
 <label id="drop">${t("restore")}<input type="file" accept=".json"></label></article>
 <article><h2>Home Assistant</h2><div id="health">…</div><button id="install" class="primary">${t("install")}</button><small>${t("resource")}</small><code>/local/auto_entry/auto-entry.js</code><code>type: custom:auto-entry-system</code>${c.entries.length ? `<code>type: custom:auto-entry-zone<br>entry: ${c.entries[0].id}</code>` : ""}</article></div><h2>${t("demo")}</h2><div class="grid">${demo()
   .map((r) => `<article>${card(r, t)}</article>`)
   .join("")}</div>`;
  $("#lang").onchange = (e) => save({ ...c, language: e.target.value });
  $("#admin").onchange = (e) =>
    save({ ...c, widgetsAdminOnly: e.target.checked });
  async function restore(file) {
    try {
      if (!file || file.size > 2e6) throw Error("Invalid file");
      const next = JSON.parse(await file.text());
      if (confirm(t("restore") + "?")) await save(next);
    } catch (e) {
      warn(e);
    }
  }
  $("#drop input").onchange = (e) => restore(e.target.files[0]);
  $("#drop").ondragover = (e) => e.preventDefault();
  $("#drop").ondrop = (e) => {
    e.preventDefault();
    restore(e.dataTransfer.files[0]);
  };
  async function health(method) {
    const box = $("#health");
    try {
      const info = await request("widgets", method);
      box.innerHTML =
        [
          ["custom_components", info.integrationCurrent],
          ["JavaScript", info.cardsCurrent],
          ["HA Core", info.loaded],
        ]
          .map(([k, v]) => k + " " + (v ? "✓" : "—"))
          .join(" · ") +
        (!info.loaded && info.integrationCurrent
          ? "<p>" + t("restart") + "</p>"
          : "");
    } catch (e) {
      box.textContent = t("error");
    }
  }
  $("#install").onclick = () => health("POST");
  health("GET");
}
async function poll() {
  if (busy) return;
  const old = data;
  try {
    const next = await request();
    if (busy || old !== data) return;
    if (
      dialog.open &&
      JSON.stringify(data.config) !== JSON.stringify(next.config)
    ) {
      dialog.close();
      warn(new Error("Configuration changed"));
    }
    const changed =
      !data ||
      data.connected !== next.connected ||
      JSON.stringify(data.config) !== JSON.stringify(next.config);
    data = next;
    if (dialog.open) dialog.refreshPulse?.();
    if (changed) render();
    else if (!settings) list();
  } catch (e) {
    if (data) {
      data.connected = false;
      if (dialog.open) dialog.refreshPulse?.();
      data.statuses = data.statuses.map((r) => ({
        ...r,
        state: "unknown",
        percent: null,
        closed: null,
        actions: {},
        autoAt: null,
        disabled: true,
        info: t("offline"),
        lock: "unknown",
      }));
      render();
    }
    warn(e);
  }
}
async function loop() {
  await poll();
  setTimeout(loop, 800);
}
loop();
