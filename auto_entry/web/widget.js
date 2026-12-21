import { translate } from "./locale.js";
export const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const paths = {
  gate: "M2 21V5h3v16m14 0V5h3v16M5 9h14M5 18h14M9 10v8m3-8v8m3-8v8",
  door: "M3 21h18M6 21V3h12v18m-4-9h1",
  wicket: "M3 21V6m18 15V6M6 20V8l6-4 6 4v12ZM6 10h12M6 18l12-8",
  remove: "M5 6h14M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7",
  add: "M12 5v14M5 12h14",
  edit: "M4 20l5-1L21 7l-4-4L5 15Zm10-14 4 4",
  settings: "M4 7h6m4 0h6M4 17h10m4 0h2M10 4v6h4V4ZM14 14v6h4v-6Z",
  lock: "M5 10h14v11H5Zm3 0V7a4 4 0 0 1 8 0v3m-4 5v2",
};
export const icon = (k) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
export const cardCss = `
.ae{padding:18px;overflow-wrap:anywhere;display:grid;gap:14px;font:14px/1.45 system-ui;color:var(--primary-text-color,#193544)}
.ae .headline,.ae .metric{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ae .headline strong{font-size:17px;flex:1;min-width:85px}
.ae .symbol{background:#e5f3f0;color:#006e62;padding:9px;display:flex;border-radius:12px}
.ae .tag{font-weight:650;font-size:13px;border-radius:9px;padding:5px 10px;background:#fff0d4;color:#844c09}
.ae .safe{background:#d9f6ec;color:#00604f}.ae .neutral{background:#e7eef4;color:#46596b}
.ae .metric{justify-content:space-between;color:var(--secondary-text-color,#536a79)}.ae .metric b{font-variant-numeric:tabular-nums}
.ae .bar{border-radius:8px;overflow:hidden;height:9px;background:#dce7ea}.ae .bar div{background:#00877a;height:100%;transition:width .25s linear}
.ae .actions{display:flex;gap:6px;flex-wrap:wrap}
.ae .actions button,.ae .clock{border:0;cursor:pointer;border-radius:12px;padding:11px 9px;min-height:44px;background:var(--secondary-background-color,#e8f1f3);color:inherit;font:inherit;font-weight:600;flex:1}
.ae .actions button:first-child{background:#007569;color:white}
.ae .actions button:disabled{opacity:.42;cursor:default}
.ae .clock{color:#00604f;background:#dcf6ef;text-align:left;display:flex;align-items:center;justify-content:space-between;font-variant-numeric:tabular-nums}
.ae .clock:disabled{cursor:default}
.ae .alert{color:#a72421;background:#ffebe8;border-radius:10px;padding:8px}
.ae .symbol{position:relative}.ae .symbol i{position:absolute;right:-5px;bottom:-5px;background:#fff;border-radius:50%;display:flex}
.ae .symbol i svg{width:16px;height:16px}
.ae+.ae{border-top:1px solid #879ba733}`;
export async function execute(hass, btn) {
  btn.disabled = true;
  try {
    await hass.callWS({
      type: "auto_entry/command",
      entry: btn.dataset.entry,
      action: btn.dataset.action,
    });
  } finally {
    btn.disabled = false;
  }
}
function controls(r, t, admin) {
  if (r.duration == null) return "";
  const gate = r.type === "gate";
  const time = r.autoAt
    ? new Date(r.autoAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "";
  const remaining = r.autoAt
    ? Math.max(0, Math.ceil((r.autoAt - Date.now()) / 1000))
    : null;
  const actions = Array.isArray(r.actions)
    ? r.actions
    : Object.keys(r.actions || {});
  return `<button class="clock ${remaining != null && remaining <= 10 ? "alert" : ""}" ${admin ? 'data-settings="' + esc(r.id) + '"' : "disabled"}>◷ ${t("autoClose")} · ${r.autocloseDisabled ? t("off") : remaining != null ? time + ' · <span data-due="' + Number(r.autoAt) + '">' + remaining + " s</span>" : r.duration + " s"} ${admin ? icon("settings") : ""}</button>
  ${r.error && r.error !== "OK" ? `<b class="alert">${esc(r.error)}</b>` : ""}
  ${r.info && r.info !== t(r.state) ? `<small>${esc(r.info)}</small>` : ""}
  ${r.blockers?.length ? `<small>${esc(r.blockers.join(", "))}</small>` : ""}
  <div class="actions">${(gate ? ["open", "stop", "close"] : ["open", "close"]).map((a) => `<button data-entry="${esc(r.id)}" data-action="${a}" ${actions.includes(a) ? "" : "disabled"}>${gate ? { open: "↑ ", close: "↓ ", stop: "■ " }[a] : ""}${t(gate ? a : a === "open" ? "unlock" : "bolt")}</button>`).join("")}</div>`;
}
export function card(r, t, admin = false) {
  const gate = r.type === "gate",
    ok = r.closed && (gate || r.lock === "locked");
  const label = t(r.state);
  return `<div class="ae"><div class="headline"><span class="symbol">${icon(r.type)}${!gate && r.lock === "locked" ? "<i>" + icon("lock") + "</i>" : ""}</span><strong>${esc(r.name)}</strong><span class="tag ${r.state === "unknown" ? "neutral" : ok && !r.moving ? "safe" : ""}">${label}</span></div>
 ${
   gate
     ? `<div class="metric">${t("percent")}<b>${r.percent == null ? "—" : r.percent + "%"}</b></div><div class="bar"><div style="width:${Number(r.percent) || 0}%"></div></div>`
     : `<div class="metric">${t("contact")}<b>${t(r.closed == null ? "unknown" : r.closed ? "closed" : "opened")}</b></div><div class="metric">${t("lock")}<b>${t(r.lock === "open" ? "opened" : r.lock)}</b></div>`
 }${controls(r, t, admin)}</div>`;
}
class AutoEntry extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.onclick = async (event) => {
      const btn = event.target.closest("button");
      if (!btn || btn.disabled) return;
      if (btn.dataset.settings) {
        this.editing =
          this.editing === btn.dataset.settings ? null : btn.dataset.settings;
        this.render();
      } else if (btn.dataset.entity) {
        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            detail: { entityId: btn.dataset.entity },
            bubbles: true,
            composed: true,
          }),
        );
      } else if (btn.dataset.action) {
        try {
          await execute(this.h, btn);
        } catch {
          this.errorUntil = Date.now() + 5000;
          this.render();
        }
      }
    };
  }
  setConfig(config) {
    this.config = config;
    this.render();
  }
  set hass(value) {
    if (this.h?.user?.id !== value.user?.id) {
      this.view = null;
      this.render();
    }
    this.h = value;
    this.start();
  }
  connectedCallback() {
    this.start();
  }
  disconnectedCallback() {
    clearInterval(this.timer);
    this.timer = null;
    this.view = null;
    this.render();
  }
  start() {
    if (!this.isConnected || !this.h || this.timer) return;
    const poll = async () => {
      if (this.busy) return;
      this.busy = true;
      const user = this.h.user?.id;
      let result;
      try {
        result = await this.h.callWS({ type: "auto_entry/status" });
      } catch (e) {
        result = {
          error: e.code === "unknown_command" ? "restart" : "offline",
        };
      }
      this.busy = false;
      if (this.isConnected && this.h?.user?.id === user) {
        if (
          JSON.stringify(this.view) !== JSON.stringify(result) ||
          this.errorUntil
        ) {
          this.view = result;
          if (this.errorUntil <= Date.now()) this.errorUntil = null;
          this.render();
        }
      }
    };
    poll();
    this.timer = setInterval(() => {
      for (const clock of this.shadowRoot.querySelectorAll("[data-due]")) {
        const seconds = Math.max(
          0,
          Math.ceil((Number(clock.dataset.due) - Date.now()) / 1000),
        );
        clock.textContent = seconds + " s";
        clock.closest("button").classList.toggle("alert", seconds <= 10);
      }
      poll();
    }, 1000);
  }
  render() {
    const t = translate(this.h?.locale?.language || this.h?.language),
      v = this.view,
      c = this.config || {};
    const rows =
      v?.statuses?.filter(
        (r) => this.localName === "auto-entry-system" || r.id === c.entry,
      ) ?? [];
    const problem =
      v?.error ||
      (v?.accessDenied
        ? "denied"
        : !v?.connected
          ? "offline"
          : !rows.length
            ? "empty"
            : null);
    const admin = this.h?.user?.is_admin;
    const settings = (r) => {
      if (!admin || this.editing !== r.id) return "";
      const base = "auto_entry_" + r.id + "_";
      const items = [
        ["switch." + base + "disabled", "disabled"],
        ["switch." + base + "autoclose_disabled", "autoclose_disabled"],
        ["number." + base + "autoclose_duration", "duration"],
      ];
      if (this.localName === "auto-entry-system")
        items.unshift(["switch.auto_entry_disabled", null]);
      for (const id of Object.keys(this.h.states))
        if (
          id.startsWith("switch." + base + "geo_") &&
          id.endsWith("_disabled")
        )
          items.push([id, null]);
      return (
        '<div class="ae"><div class="actions">' +
        items
          .filter(([id]) => this.h.states[id])
          .map(
            ([id, k]) =>
              `<button data-entity="${esc(id)}">${esc(k ? t(k) : this.h.states[id].attributes.friendly_name)} · ${esc(this.h.states[id].state)}</button>`,
          )
          .join("") +
        "</div></div>"
      );
    };
    this.shadowRoot.innerHTML = `<style>${cardCss}ha-card{display:block}p{padding:16px}</style><ha-card>${
      problem
        ? `<p>${t(problem)}</p>`
        : (this.errorUntil > Date.now()
            ? "<p>" + t("commandError") + "</p>"
            : "") +
          rows
            .map((r) => {
              const timestamp = Date.parse(
                this.h.states?.["sensor.auto_entry_" + r.id + "_autoclose_at"]
                  ?.state,
              );
              const autoAt =
                r.autoAt && Math.abs(timestamp - r.autoAt) < 1000
                  ? timestamp
                  : r.autoAt;
              return card({ ...r, autoAt }, t, admin) + settings(r);
            })
            .join("")
    }</ha-card>`;
  }
  getCardSize() {
    return 3;
  }
}
customElements.define("auto-entry-system", AutoEntry);
customElements.define("auto-entry-zone", class extends AutoEntry {});
