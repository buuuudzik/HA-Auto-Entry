import { card, cardCss, icon, esc } from "./widget.js";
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
  },
  {
    type: "door",
    state: "locked",
    closed: true,
    lock: "locked",
    name: t("door"),
  },
  {
    type: "wicket",
    state: "opened",
    closed: false,
    lock: "unlocked",
    name: t("wicket"),
  },
];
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
  $("header").innerHTML =
    `<nav><strong>${icon("gate")} AutoEntry</strong><span class="live ${data.connected ? "online" : ""}">● ${t(data.connected ? "online" : "offline")}</span><button id="switch">${icon(settings ? "gate" : "settings")}${t(settings ? "entries" : "settings")}</button></nav>`;
  $("#switch").onclick = () => {
    settings = !settings;
    render();
  };
  if (settings) return preferences();
  $("main").innerHTML =
    `<div class="title"><h1>${t("entries")} <small>${c.entries.length}</small></h1><button id="add" class="primary">${icon("add")}${t("add")}</button></div><div id="list" class="grid"></div>`;
  $("#add").onclick = () => edit();
  previous = "";
  list();
}
function list() {
  const key = JSON.stringify(data.statuses);
  if (key === previous) return;
  previous = key;
  const empty = !data.statuses.length;
  $("#list").innerHTML =
    (empty ? `<div class="wide">${t("empty")} · ${t("demo")}</div>` : "") +
    (empty ? demo() : data.statuses)
      .map(
        (r, i) =>
          `<article>${card(r, t)}${empty ? "" : `<footer><small>${t(r.type)}</small><button data-index="${i}">${icon("edit")}${t("edit")}</button></footer>`}</article>`,
      )
      .join("");
  for (const btn of document.querySelectorAll("[data-index]"))
    btn.onclick = () => edit(data.config.entries[btn.dataset.index]);
}
async function save(config) {
  if (busy) return;
  busy = true;
  try {
    data = await request("config", "PUT", config);
    dialog.close();
    render();
  } catch (e) {
    warn(e);
    if (dialog.open) $("#issue").textContent = t("error");
  } finally {
    busy = false;
  }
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
  const measured = data.statuses.find((r) => r.id === e.id)?.learned;
  dialog.innerHTML = `<form><h2>${t(entry ? "edit" : "add")}</h2><div class="types">${["gate", "door", "wicket"].map((k) => `<label><input type="radio" name="type" value="${k}" ${e.type === k ? "checked" : ""}>${icon(k)}${t(k)}</label>`).join("")}</div>
 ${input("name", "text", "required maxlength=80")}
 <datalist id="all">${choices(data.entities)}</datalist><datalist id="locks">${choices(data.entities.filter((id) => id.startsWith("lock.")))}</datalist>
 ${entity("contact")}<label>${t("closedWhen")}<select name="closedWhen">${options(Object.fromEntries(["off", "on", "open", "closed", "true", "false", "0", "1"].map((k) => [k, k])), e.closedWhen)}</select></label>
 <fieldset id="gate">${entity("lamp")}<div class="times">${["openSeconds", "closeSeconds"].map((k) => input(k, "number", `min="1" max="3600" step="any" placeholder="${t("auto")}"`)).join("")}</div>
 <small>${t("hint")}</small>${measured?.open ? `<strong>${t("learned")} ↑ ${measured.open.toFixed(1)} s ↓ ${measured.close.toFixed(1)} s</strong><label class="inline"><input type="checkbox" id="reset">${t("reset")}</label>` : ""}</fieldset>
 <fieldset id="lock">${entity("lock")}</fieldset>
 ${entry ? `<code>sensor.auto_entry_${e.id}_status<br>${e.type === "gate" ? "sensor.auto_entry_" + e.id + "_percent_closed<br>" : ""}type: custom:auto-entry-zone<br>entry: ${e.id}</code>` : ""}
 <div id="issue" role="alert"></div><div class="buttons">${entry ? `<button id="remove" type="button">${t("remove")}</button>` : ""}<button id="cancel" type="button">${t("cancel")}</button><button class="primary">${t("save")}</button></div></form>`;
  const form = $("form");
  function change() {
    const gate = form.elements.type.value === "gate";
    $("#gate").hidden = $("#gate").disabled = !gate;
    $("#lock").hidden = $("#lock").disabled = gate;
  }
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
    const changed =
      !data ||
      data.connected !== next.connected ||
      JSON.stringify(data.config) !== JSON.stringify(next.config);
    data = next;
    if (changed) render();
    else if (!settings) list();
  } catch (e) {
    if (data) {
      data.connected = false;
      data.statuses = data.statuses.map((r) => ({
        ...r,
        state: "unknown",
        percent: null,
        closed: null,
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
