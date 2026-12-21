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
.ae+.ae{border-top:1px solid #879ba733}`;
export function card(r, t) {
  const gate = r.type === "gate",
    ok = r.closed && (gate || r.lock === "locked");
  const label = t(r.state);
  return `<div class="ae"><div class="headline"><span class="symbol">${icon(r.type)}</span><strong>${esc(r.name)}</strong><span class="tag ${r.state === "unknown" ? "neutral" : ok && !r.moving ? "safe" : ""}">${label}</span></div>
 ${
   gate
     ? `<div class="metric">${t("percent")}<b>${r.percent == null ? "—" : r.percent + "%"}</b></div><div class="bar"><div style="width:${Number(r.percent) || 0}%"></div></div>`
     : `<div class="metric">${t("contact")}<b>${t(r.closed == null ? "unknown" : r.closed ? "closed" : "opened")}</b></div><div class="metric">${t("lock")}<b>${t(r.lock === "open" ? "opened" : r.lock)}</b></div>`
 }</div>`;
}
class AutoEntry extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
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
        this.view = result;
        this.render();
      }
    };
    poll();
    this.timer = setInterval(poll, 1000);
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
    this.shadowRoot.innerHTML = `<style>${cardCss}ha-card{display:block}p{padding:16px}</style><ha-card>${problem ? `<p>${t(problem)}</p>` : rows.map((r) => card(r, t)).join("")}</ha-card>`;
  }
  getCardSize() {
    return 3;
  }
}
customElements.define("auto-entry-system", AutoEntry);
customElements.define("auto-entry-zone", class extends AutoEntry {});
