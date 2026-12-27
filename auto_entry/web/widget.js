import { setupJourneys, readSource } from "./journey.js";
import { translate } from "./locale.js";
export const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const paths = {
  camera: "M3 6h4l2-3h6l2 3h4v14H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  pulse: "M2 12h5l3-9 4 18 3-9h5",
  minus: "M5 12h14",
  power: "M12 2v10M6 5a9 9 0 1 0 12 0",
  car: "M3 11l3-6h12l3 6v7H3zM3 11h18M6 14h2m8 0h2M5 18v2m14-2v2",
  person:
    "M16 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M6 12l3-4 4-1 3 5h4M13 8l-2 6 5 3 1 5M11 14l-3 6-5 1M2 5h5M1 9h3",
  pause: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 9v6m4-6v6",
  restart: "M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2",
  gear: "M10 2h4l.6 2.8 2 .9 2.5-1.4 2.3 3.4-2 2 .3 2.2 2.4 1.7-1.3 3.8-3-.2-1.5 1.6-.3 2.9H8l-.4-2.9-1.5-1.6-2.9.2L2 13.6l2.4-1.7.3-2.2-2-2L5 4.3l2.5 1.4 2-.9ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  clock: "M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 8v5l3 2M9 1h6",
  shield: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5ZM8 12l3 3 5-6",
  pin: "M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  open: "M8 5H3v14h5M16 5h5v14h-5M9 9l-3 3 3 3m6-6 3 3-3 3",
  close: "M2 5h8v14H2ZM14 5h8v14h-8ZM6 9v6m12-6v6",
  stop: "M5 5h14v14H5Z",
  unlock: "M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0m-4 8v2",
  alert: "M12 3 2 21h20ZM12 10v4m0 3v.2",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.3",
  spinner: "M21 12a9 9 0 1 1-9-9",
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
  `<svg class="${k === "spinner" ? "working" : ""}" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
export const cardCss = `
.ae{--ink:var(--primary-text-color,#193544);--muted:var(--secondary-text-color,#536a79);--tint:var(--secondary-background-color,#edf4f5);display:grid;min-width:0;gap:12px;padding:17px;color:var(--ink);font:14px/1.4 system-ui;overflow-wrap:anywhere}
.ae *{box-sizing:border-box}
.ae .headline,.ae .metric,.ae .chips,.ae .actions,.ae .tag,.ae .clock,.ae button,.ae .note{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.ae .headline strong{font-size:17px;line-height:1.25;flex:1;min-width:88px;letter-spacing:-.3px}
.ae .headline>svg{color:#079b88}
.ae[data-door-alert] .headline>svg{color:#e33c42}
.ae .door-warning{display:flex;align-items:center;gap:9px;padding:10px 12px;border-radius:12px;background:#ffe8e6;color:#991b24;font-size:14px;font-weight:750;line-height:1.35}
.ae .door-warning svg{flex:none;stroke-width:2.2}
.ae[data-door-alert="open"] .door-warning{background:#bd202b;color:#fff}
.ae .tag,.ae .clock{font-size:12px;font-weight:650;padding:5px 9px;border-radius:20px;gap:5px;background:#fff0d4;color:#884d03}
.ae .safe{background:#d8f6e8;color:#006449}
.ae .neutral{background:var(--tint);color:var(--muted)}
.ae .motion{background:#dcf2ff;color:#115e90}
.ae .tag svg,.ae .clock svg,.ae .metric svg,.ae .note svg{width:16px;height:16px;flex:none}
.ae .stage{position:relative}
.camera-frame{position:relative;display:block;min-width:0}
.camera-overlay{opacity:.94;position:absolute;z-index:2;overflow:hidden;border-radius:14px;background:rgba(7,22,30,.86);color:white;display:grid;gap:2px;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);font:600 12px/1.3 system-ui}
.camera-pane{position:relative;overflow:hidden;min-width:0;display:grid;place-items:center;background:#09151b80}
.camera-pane img,.camera-pane ha-camera-stream{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}
.camera-pane small{position:absolute;left:6px;bottom:5px;max-width:calc(100% - 12px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:3px 6px;border-radius:6px;background:#06151bd9;color:white;font-size:11px}
.camera-tools{position:absolute;top:5px;left:5px;right:5px;display:flex;align-items:center;gap:4px;pointer-events:none}
.camera-tools button{border:0;cursor:pointer;background:#071e28dc;color:white;border-radius:10px;display:grid;place-items:center;height:32px;min-width:32px;padding:0 7px;font:inherit;pointer-events:auto}
.camera-tools button[aria-pressed=true]{background:#007769;box-shadow:inset 0 0 0 1px #87efdc}
.camera-tools button:last-child{margin-left:auto;font-size:20px}
.options .camera-mode select{max-width:45%;background:var(--tint);color:var(--ink);border:0;border-radius:8px;padding:8px}
.ae .percent{position:absolute;top:8px;right:8px;padding:3px 8px;border-radius:10px;background:#ffffffd9;color:#193544;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
.ae .scene{display:block;width:100%;border-radius:14px;max-height:164px;background:#e1f3f5}
.ae .metric{justify-content:space-between;font-size:13px;font-weight:550;color:var(--muted);gap:5px}
.ae .metric b{display:flex;align-items:center;gap:5px;color:var(--ink);font-variant-numeric:tabular-nums}
.ae .bar{margin-top:-5px;border-radius:6px;overflow:hidden;height:5px;background:var(--tint)}
.ae .bar div{background:#009683;height:100%;transform-origin:left}
.ae .chips{gap:6px}.ae .metric:has(+.chips){margin-bottom:12px}
.ae button{border:0;cursor:pointer;justify-content:center;transition:background .16s,transform .16s;font:inherit;color:inherit;min-width:0}
.ae .actions button,.ae .gear{padding:10px 7px;min-height:44px;background:var(--tint);border-radius:12px;font-size:13px;font-weight:650;flex:1}
.ae .gear{padding:7px;flex:none;min-height:34px}
.ae .gear svg{transition:transform .35s}
.ae .gear:hover svg{transform:rotate(50deg)}
.ae .actions button[data-preferred]{background:#007769;color:#fff}
.ae .actions button[data-action=stop][data-preferred]{background:#ffead6;color:#99400b}
.ae .pause-row{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.ae .pause-row button[data-pause]{font-size:12px;padding:8px 4px;line-height:1.35}
.ae .snooze{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:13px;font-weight:650;border-radius:12px;background:#fff0d4;color:#754407;padding:5px 8px 5px 12px}
.ae .snooze span{display:flex;align-items:center;gap:6px;min-height:32px}
.ae button[data-pause]{font-size:13px;font-weight:650;border-radius:10px;min-height:36px;padding:7px 12px;background:var(--tint);width:100%}
.ae .snooze button[data-pause]{width:auto;color:#754407;background:#fff}
.ae button:disabled{opacity:.52;cursor:default}
.ae button:enabled:hover{filter:brightness(.93);transform:translateY(-1px)}
.ae button:enabled:active{transform:scale(.965)}
.ae .clock{color:#006556;background:#dcf6ef;font-variant-numeric:tabular-nums}
.ae .clock.idle{color:var(--muted);background:var(--tint)}
.ae .alert{color:#aa2929;background:#ffebe8}
.ae .note{font-size:13px;border-radius:9px;padding:8px;flex-wrap:nowrap}
.ae .note:not(.alert){background:var(--tint);color:var(--muted)}
.ae+.ae{border-top:1px solid #879ba733}
.ae .signal{animation:aePulse 1.4s ease-in-out infinite}
.ae .working{animation:aeSpin 2s linear infinite}
dialog.options{box-sizing:border-box;width:min(440px,95vw);max-width:95vw;max-height:92dvh;overflow:hidden;border:0;border-radius:22px;padding:0;background:var(--card-background-color,#fff);color:var(--primary-text-color,#193544);box-shadow:0 20px 70px #102e4055;--line:var(--divider-color,#dce7ea)}
.options::backdrop{background:#102e405c}
.options form.ae{padding:0;gap:0;display:flex;flex-direction:column;max-height:92dvh}
.options header,.options footer{padding:16px 20px;flex:none}
.options header{display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--line)}
.options header strong{display:block;font-size:18px;line-height:1.25}
.options header small{font-weight:600}
.options .emblem{display:grid;place-items:center;flex:none;width:44px;height:44px;background:#d9f6ee;color:#006e60;border-radius:14px}
.options .emblem svg{width:26px;height:26px}
.options .gear{margin-left:auto;width:36px;border-radius:50%}
.options main{overflow:auto;overscroll-behavior:contain;padding:4px 20px 16px}
.options small,.options summary{color:var(--muted);font-size:12px;line-height:1.45}
.options small{display:block}
.options .setting{display:flex;gap:10px;align-items:center;min-height:58px;padding:10px 0}
.options .setting+.setting{border-top:1px solid var(--line)}
.options .setting>svg{color:var(--muted);flex:none}
.options .toggle{cursor:pointer;font-size:15px;font-weight:650}
.options .toggle input{appearance:none;cursor:pointer;width:44px;height:26px;padding:3px;background:#829099;border-radius:20px;margin:0 0 0 auto;flex:none}
.options .toggle input:checked{background:#007769}
.options .toggle input::before{content:"";display:block;width:20px;height:20px;border-radius:50%;background:white;box-shadow:0 1px 3px #0002;transition:transform .16s}
.options .toggle input:checked::before{transform:translateX(18px)}
.options .timing{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin:0 0 12px 0}
.options .timing>span{display:flex;align-items:center;background:var(--tint);border-radius:11px;padding:3px;gap:3px}
.options .timing button{width:35px;height:35px;background:var(--card-background-color,#fff);border-radius:9px}
.options .timing input{appearance:textfield;width:57px;border:0;text-align:center;padding:0;font:600 16px system-ui;background:transparent;color:inherit}
.options input::-webkit-inner-spin-button{appearance:none}
.options select{font:600 13px system-ui;color:inherit;background:var(--tint);border:1px solid transparent;border-radius:10px;padding:9px 5px}
.options .sources{border-top:1px solid var(--line);padding-top:16px;margin-top:8px}
.options .source{min-width:0;flex:1}
.options .source strong{font-weight:620}
.options .source+select{max-width:56%}
.options .source+select:has(option:checked:not([value=off])){color:#006452;background:#daf5ec}
.options summary{cursor:pointer;padding:7px 0;font-weight:600}
.options details small{margin:6px 0}
.options footer{border-top:1px solid var(--line)}
.options .actions button{font-size:14px}
.options [role=alert],.options [role=status],.options .hint{color:var(--primary-text-color,#193544);background:var(--tint);border-radius:10px;padding:10px;margin:8px 0;font-size:13px}
.options [role=alert]{color:var(--error-color,#b74018)}
.options [role]:empty:not(input),.options [hidden]{display:none}
@media(max-width:390px){.options header,.options footer,.options main{padding-inline:14px}.options .timing{margin-left:0}.options .setting{gap:7px}}
.options .journey{background:var(--secondary-background-color,#edf5f5);border-radius:12px;padding:0 12px;min-width:0}
.options .journey summary{cursor:pointer;padding:10px 0;font-size:13px;font-weight:650;color:var(--primary-text-color,#075e55)}
.options .journey label{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;font-size:13px;overflow-wrap:anywhere;border-top:1px solid var(--divider-color,#d7e4e6)}
.options .journey select,.options .journey input{width:44%;min-width:0;flex:none;font:inherit;padding:8px 4px;background:var(--card-background-color,#fff);color:inherit;border:0;border-radius:8px}
.options .journey small{display:block;padding:8px 0 12px}
.options .journey[hidden]{display:none}
@keyframes aeStride{from{transform:rotate(-30deg)}to{transform:rotate(30deg)}}
@keyframes aeWalk{from{transform:translateX(-17px)}to{transform:translateX(17px)}}
.ae .walker{animation:aeWalk 1.8s linear infinite alternate}
.ae .stride{animation:aeStride .45s ease-in-out infinite alternate}
.ae .stride.back{animation-direction:alternate-reverse}
@keyframes aePulse{50%{opacity:.26}}
@keyframes aeSpin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.ae *{transition:none!important;animation:none!important}}
`;

const runningGates = new WeakMap();
function leafTransform(fraction, side) {
  const angle = (1 - fraction) * Math.PI * 0.45;
  return `matrix(${Math.cos(angle)},${side * Math.sin(angle) * 0.13},0,1,0,0)`;
}

// One clock for the percentage, bar and both leaves. A redraw (e.g. feedback)
// resumes the same interval instead of predicting another second of travel.
function animateGate(node, previous, interval) {
  const { direction, position, target } = node.dataset;
  const measured = Number(position);
  if (!["opening","closing"].includes(direction) || measured === 0 || measured === 100) return;
  const opening = direction === "opening";
  const end = target == null ? measured : Number(target);
  const same = previous?.direction === direction;
  const start = same ? previous.value : measured;
  if (!Number.isFinite(end) || (opening ? start < end : start > end)) return;
  const now = performance.now();
  const until = start === end ? now : same && previous.end === end ? previous.until : now + interval;
  const label = node.querySelector("[data-percent]");
  const bar = node.querySelector(".bar div");
  const leaves = node.querySelectorAll("[data-leaf]");
  const animation = { value:start, direction, end, until };
  runningGates.set(node, animation);
  function frame(time) {
    if (!node.isConnected) return;
    const progress = until <= now ? 1 : Math.max(0,Math.min(1,(time-now)/(until-now)));
    const value = start + (end-start)*progress;
    animation.value = value;
    const text = Math.round(value)+"%";
    if (label && label.textContent !== text) label.textContent = text;
    if (bar) bar.style.transform = "scaleX(" + value/100 + ")";
    for (const leaf of leaves) leaf.style.transform = leafTransform(value/100, Number(leaf.dataset.leaf));
    if (progress < 1) animation.frame = requestAnimationFrame(frame);
  }
  frame(now);
}

export function paint(root, html, interval = 1000) {
  const prior = new Map(), gates = new Map();
  const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const node of root.querySelectorAll("[data-gate]")) {
    const old = runningGates.get(node);
    if (old?.frame != null) cancelAnimationFrame(old.frame);
    gates.set(node.dataset.gate, old ?? {value:Number(node.dataset.position),direction:node.dataset.direction});
  }
  if (animate)
    for (const node of root.querySelectorAll("[data-hinge]"))
      prior.set(node.dataset.hinge, getComputedStyle(node).transform);
  root.innerHTML = html;
  if (!animate) return;
  for (const node of root.querySelectorAll("[data-gate]"))
    animateGate(node,gates.get(node.dataset.gate),interval);
  for (const node of root.querySelectorAll("[data-hinge]")) {
    const from = prior.get(node.dataset.hinge), to = getComputedStyle(node).transform;
    if (from && from !== to)
      node.animate([{ transform: from }, { transform: to }], {duration:760,easing:"ease-in-out"});
  }
}
function landscape() {
  const tree = (x, y, k) =>
    `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0v-37" stroke="#688981" stroke-width="3"/><path d="M0-65C-5-65-17-20-9-13Q0-6 9-13C17-20 5-65 0-65" fill="#70b6a4"/><path d="M0-60V-10Q15-9 10-29Z" fill="#49988b"/></g>`;
  return `<path fill="#def2f6" d="M0 0h320v132H0z"/><circle cx="247" cy="27" r="15" fill="#ffda91"/>
    <path fill="#fff" opacity=".8" d="M41 25a8 8 0 0 1 8-7 12 12 0 0 1 22 2 7 7 0 0 1 8 5Zm136-8a6 6 0 0 1 6-5 9 9 0 0 1 16 2q6-1 7 3Z"/>
    <path fill="#b9dfe0" d="M0 60Q50 20 130 52T320 33V110H0Z"/><path fill="#96cec0" d="M0 50Q105 80 192 48T320 66V110H0Z"/>
    <path fill="#c1dfc5" d="M0 74h320v58H0Z"/><path fill="#f3f0e5" d="M147 74h26l75 58H72Z"/>
    ${tree(13, 96, 1.12)}${tree(30, 91, 0.76)}${tree(302, 93, 1.22)}${tree(281, 91, 0.67)}
    <path fill="#6ab39a" d="M0 105V78q10-14 22-4 14-16 31 1 22-8 26 15v15Zm320 0V70q-12-10-24 0-17-9-25 7-25-3-27 21v7Z"/>`;
}
const movingPerson = (r) => r.motionDetected ||
  (r.detection?.motion && r.detection.phase !== "tail");
function person() {
  return `<g stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <circle cy="-8" r="2.4" fill="currentColor" stroke="none"/>
    <g transform="translate(0 2)">
      <path class="stride back" opacity=".72" d="M0 0v7.5"/>
      <path class="stride" d="M0 0v7.5"/>
    </g>
    <g transform="translate(0 -3)">
      <path class="stride" opacity=".72" d="M0 0v4l1 2"/>
      <path class="stride back" d="M0 0v4l1 2"/>
    </g>
    <path d="M0-3.5V2" stroke-width="4"/>
  </g>`;
}
function doorAlert(r) {
  if (r.type !== "door") return null;
  if (r.closed === false) return "open";
  if (["unlocked", "open"].includes(r.lock)) return "unlocked";
  return null;
}
function entrance(r, t) {
  const gate = r.type === "gate",
    door = r.type === "door";
  const known = gate ? r.percent != null : r.closed != null;
  const fraction = gate ? r.percent / 100 : r.closed ? 1 : 0;
  const key = esc(r.id || r.type) + "-" + r.type;
  // Project both leaves onto the same ground plane, mirrored about the centre.
  const hinge = (side, x, body) =>
    `<g ${gate ? `data-leaf="${side}"` : `data-hinge="${key}-${side}"`} style="transform-origin:${x}px 75px;transform:${leafTransform(fraction,side)}">${body}</g>`;
  let art = "";
  if (door) {
    const pot = (x, y) =>
      `<g transform="translate(${x} ${y})"><path fill="#398678" d="M0 0Q-25-23-18-27Q-7-27 0-7Q-8-43 0-43Q10-40 4-9Q14-32 19-25Q19-16 4 0Z"/><path d="M-13-2H13L9 16H-9Z" fill="#d18455"/><rect x="-15" y="-4" width="30" height="6" rx="2" fill="#eba778"/></g>`;
    art = `<path fill="#f2eade" d="M0 0h320v132H0z"/><path fill="#e9ddce" d="M0 0h70l70 110H0ZM306 0h14v111h-66Z"/>
    <path d="M0 110h320v22H0z" fill="#d9cec0"/><path d="M98 123h124l-13-10h-98Z" fill="#ac8d72"/>
    <rect x="117" y="9" width="86" height="105" rx="3" fill="#fffdf5"/><path fill="#233e46" d="M122 114V14h76v100Z"/>
    <path fill="#47606a" d="M122 114l22-22h54v22Z"/><path fill="#fcda90" d="M96 35l-14 32h39l-15-32Z" opacity=".55"/>
    <rect x="94" y="26" width="14" height="14" rx="3" fill="#304b53"/><path stroke="#ffce76" stroke-width="3" d="M96 39h10"/>
    ${pot(73, 98)}${pot(241, 98)}
    ${
      known
        ? hinge(
            1,
            124,
            `<rect x="124" y="16" width="72" height="98" fill="#126c68"/><path d="M130 108V22h60v86Z" stroke="#144b4e" stroke-width="2" fill="#1e8178"/>
    <rect x="139" y="29" width="42" height="28" fill="#bce2e5" stroke="#16595a" stroke-width="3"/><path fill="#e3f6f7" d="M141 31h22l-22 20ZM176 31h3v7l-18 17h-9Z"/>
    <path d="M160 30v26m-20-13h40" stroke="#16595a" stroke-width="3"/><path d="M139 67h36v32h-36Z" fill="none" stroke="#17645d" stroke-width="2"/><circle cx="186" cy="74" r="4" fill="#ffc670"/>`,
          )
        : ""
    }`;
  } else {
    art = landscape();
    const a = gate ? 46 : 116,
      b = 320 - a;
    if (!gate)
      art += `<path fill="#367f71" d="M0 71H110v39H0Zm210 0h110v39H210Z"/><path d="M0 74H110m100 0h110" stroke="#65a588" stroke-width="7"/>`;
    art += `<ellipse cx="160" cy="113" rx="${gate ? 142 : 77}" ry="5" fill="#244d55" opacity=".13"/>`;
    for (const x of [a - 10, b + 10])
      art += `<g transform="translate(${x} 0)"><rect x="-9" y="36" width="18" height="77" rx="1" fill="#405867"/><path fill="#293d4b" d="M3 36h6v77H3z"/><rect x="-11" y="32" width="22" height="6" rx="2" fill="#243d4a"/><rect x="-6" y="43" width="11" height="4" rx="2" fill="#ffcd75" class="${r.moving ? "signal" : ""}"/></g>`;
    if (known && gate) {
      const leaf = `<path d="M46 57Q100 36 158 35V109H46Z" fill="#c1e6e9" fill-opacity=".72"/>
      ${Array.from({ length: 10 }, (_, i) => `<path d="M${55 + i * 10.4} ${35 + 19 * (1 - i / 10) ** 2}V106" stroke="#1b7c82" stroke-width="5"/>`).join("")}
      <path d="M46 57Q100 36 158 35V109H46ZM46 99H158" stroke="#203f4b" fill="none" stroke-width="4" stroke-linejoin="round"/>`;
      art +=
        hinge(1, a, leaf) +
        hinge(-1, b, `<g transform="translate(320 0) scale(-1 1)">${leaf}</g>`);
    } else if (known) {
      art += hinge(
        1,
        a,
        `<path fill="#263e4d" d="M116 36h88v75h-88z"/>${Array.from({ length: 8 }, (_, i) => `<rect x="120" y="${40 + i * 8.5}" width="80" height="6.8" fill="${i % 2 ? "#c98e58" : "#db9e69"}"/>`).join("")}<rect x="185" y="64" width="12" height="20" rx="2" fill="#223d4c"/><path d="M192 70h-15" stroke="#fff1d2" stroke-width="3" stroke-linecap="round"/>`,
      );
    }
  }
  if (!known)
    art += `<rect width="320" height="132" fill="#d6e2e8" opacity=".83"/><circle cx="160" cy="66" r="21" fill="#526776"/><text x="160" y="75" font-size="26" text-anchor="middle" fill="white">?</text>`;
  let label = "";
  if (door && r.closed === false) {
    label = esc(t("doorOpen"));
    art += `<g data-door-open="true">
      <path d="M121 113V13h78v100" fill="none" stroke="#cf2534" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="160" cy="64" r="17" fill="#c91d2b" stroke="white" stroke-width="2"/>
      <path d="M160 55v10m0 7v.2" stroke="white" stroke-width="4" stroke-linecap="round"/>
    </g>`;
  }
  if (door && r.closed && ["locked", "unlocked", "open"].includes(r.lock)) {
    const locked = r.lock === "locked";
    label = esc(t(locked ? "locked" : "unlocked"));
    art += `<g transform="translate(160 85)" data-lock="${locked ? "locked" : "unlocked"}">
      <circle r="16" fill="${locked ? "#143d46" : "#c91d2b"}" stroke="${locked ? "none" : "white"}" stroke-width="1.7"/>
      <path d="${locked ? "M-5-2v-3a5 5 0 0 1 10 0v3" : "M-5-2v-3a5 5 0 0 1 10 0"}" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <rect x="-8" y="-2" width="16" height="12" rx="3" fill="${locked ? "#6debc4" : "#fff"}"/>
      <path d="M0 3v3" stroke="${locked ? "#143d46" : "#c91d2b"}" stroke-linecap="round" stroke-width="3"/></g>`;
  }
  if (gate && r.lamp) {
    const lit = r.lamp === "lit";
    label = esc(t("lamp") + " · " + t(r.lamp));
    art += `<g transform="translate(284 32)"><title>${label}</title>
      ${lit ? '<circle cy="-8" r="17" fill="#ffbc27" opacity=".27"/><path d="M0-19v-5M-10-16l-4-4M10-16l4-4M-12-8h-5M12-8h5" stroke="#dc7900" stroke-width="2.4" stroke-linecap="round"/>' : ""}
      <path d="M-7-3v-6a7 7 0 0 1 14 0v6Z" fill="${lit ? "#ffb400" : "#91a4af"}" stroke="${lit ? "#c06400" : "#445a69"}" stroke-width="1.5"/>
      <rect x="-9" y="-4" width="18" height="4" rx="1" fill="#243d4a"/>
      ${r.lamp === "unknown" ? '<text y="-5" text-anchor="middle" fill="#142d39" font-size="12" font-weight="bold">?</text>' : '<path d="M-4-8q0-5 4-5" stroke="white" fill="none" stroke-width="2" stroke-linecap="round"/>'}</g>`;
  }
  if (movingPerson(r)) {
    label = [label, t("detected")].filter(Boolean).join(" · ");
    art += `<g transform="translate(82 99)" color="#103e59">
      <g class="walker">
        <ellipse cy="23" rx="14" ry="3" fill="#102e40" opacity=".25"/>
        <g transform="scale(2.15)" style="filter:drop-shadow(0 0 1px white)">${person()}</g>
      </g></g>`;
  }
  return `<svg class="scene" style="background:${door ? "#f2eade" : "#def2f6"}" viewBox="0 0 320 132" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${art}</svg>`;
}
export function commandProblem(err) {
  if (
    [
      "automationPaused",
      "systemOff",
      "zoneOff",
      "geoPriority",
      "obstacle",
      "missing",
      "noInput",
      "unsafePulse",
      "cycleOffline",
      "relayHeld",
      "noControl",
      "commandBusy",
    ].includes(err?.code)
  )
    return err.code;
  switch (err?.code) {
    case "unknown_command":
      return "missingCommand";
    case "unauthorized":
    case "forbidden":
      return "denied";
    case "blocked":
      return "actionBlocked";
    case "service_failed":
      return "serviceFailed";
    case "offline":
      return "offline";
    case "connection_lost":
      return "noReply";
    default:
      return "commandError";
  }
}

export function lockResult(lock, expired, action, initial) {
  const opening = action === "open";
  if (lock !== initial) {
    if (opening && ["unlocked", "open"].includes(lock)) return "unlocked";
    if (!opening && lock === "locked") return "locked";
  }
  if (lock === "jammed") return "jammed";
  return expired ? (opening ? "noUnlock" : "noLock") : "waitingLock";
}

export async function execute(hass, btn) {
  await hass.callWS({
    type: "auto_entry/command",
    entry: btn.dataset.entry,
    action: btn.dataset.action,
    ...(btn.dataset.phase ? {expectedStep:btn.dataset.phase} : {}),
  });
}
function pauseControl(r, t, editable) {
  if (r.duration == null) return "";
  const until = r.pauseUntil && new Date(r.pauseUntil).toLocaleTimeString([], {
    hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const button = editable && until
    ? `<button type="button" data-entry="${esc(r.id)}" data-pause="false">${t("resumeNow")}</button>`
    : "";
  return until ? `<div class="snooze" role="status"><span>${icon("pause")}${t("pauseUntil")} ${until}</span>${button}</div>` : !editable || r.disabled ? "" :
    `<div class="pause-row"><button type="button" data-entry="${esc(r.id)}" data-pause="true">${icon("pause")}${t("pauseHour")}</button><button type="button" data-entry="${esc(r.id)}" data-pause="today">${icon("power")}${t("pauseDay")}</button></div>`;
}
function pulseState(r) {
  const gate = r.type === "gate";
  const available = a => Array.isArray(r.actions) ? r.actions.includes(a) : !!r.actions?.[a];
  const recovery = gate && !r.pauseUntil && available("recover");
  const sync = gate && (r.needsSync || recovery);
  const phase = r.stepPhase;
  const pulse = recovery ? "recover" : "step";
  const canPulse = !r.pauseUntil && (recovery ||
    (!sync && available("step") && ["open","close","stop"].includes(phase)));
  return { available, sync, canPulse, pulse, phase, recovery };
}

export function pulseControl(r, t) {
  if (r?.type !== "gate") return "";
  const { sync, canPulse, pulse, phase, recovery } = pulseState(r);
  if (!r.cyclic && !sync) return "";
  return `<div class="actions"><button type="button" data-entry="${esc(r.id)}" data-action="${pulse}" ${phase === "stop" ? "" : `data-confirm="${esc(r.name)} · ${esc(t("confirmPulse"))}"`} ${!recovery && phase ? `data-phase="${esc(phase)}"` : ""} ${!canPulse ? "disabled" : "data-preferred"}>${icon("pulse")}${t("rawStep")}</button></div>`;
}

function controls(r, t) {
  if (r.duration == null) return "";
  const gate = r.type === "gate";
  const { available, sync, canPulse } = pulseState(r);
  const calibrated = r.closed === true && r.moving === false && r.state === "closed";
  const guide = r.guided && (r.moving ? "guideMotion" : calibrated ? "guideDone" :
    r.closed == null || r.state === "unknown" ? "noInput" :
    !canPulse ? "waiting" : "guideIdle");
  // Colour is a suggestion, independent of which commands the server offers.
  const suggested = gate
    ? r.moving || ["opening", "closing", "moving"].includes(r.state)
      ? "stop"
      : r.state === "closed"
        ? "open"
        : ["opened", "not_closed", "partial"].includes(r.state)
          ? "close"
          : null
    : r.lock === "locked"
      ? "open"
      : ["unlocked", "open"].includes(r.lock)
        ? "close"
        : null;
  const time = r.autoAt
    ? new Date(r.autoAt).toLocaleTimeString([], {
        hourCycle: "h23",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "";
  const remaining = r.autoAt
    ? Math.max(0, Math.ceil((r.autoAt - Date.now()) / 1000))
    : null;
  const duration =
    r.duration % 60 === 0 ? r.duration / 60 + " min" : r.duration + " s";
  const idle = r.pauseUntil || r.autocloseDisabled || r.autoBlocked || r.disabled || r.blocked;
  const d = r.detection;
  const paused = d?.timer === "paused";
  const badge =
    movingPerson(r)
      ? `<span class="tag motion"><svg width="22" height="22" viewBox="-12 -12 24 24" aria-hidden="true">${person()}</svg>${t("detected")}</span>`
      : d && d.phase !== "tail"
      ? `<span class="tag motion">${icon("info")}${t("signal")}</span>`
      : "";
  const reason = d?.timer
    ? t(paused ? (d.motion ? "pauseMotion" : "pauseTimer") : "resetTimer")
    : r.autoAt && r.restartedBy
      ? t(r.restartedBy === "motion" ? "afterMotion" : "afterSignal")
      : "";
  const info = r.autoBlocked && !r.info ? t("autoBlocked") : r.info;
  return `<div class="chips"><span class="clock ${idle ? "idle" : ""} ${remaining != null && remaining <= 10 ? "alert" : ""}">${icon(paused ? "pause" : reason ? "restart" : "clock")}${t("autoClose")} · ${r.autocloseDisabled ? t("off") : remaining != null ? time + ' · <span data-due="' + Number(r.autoAt) + '">' + remaining + " s</span>" : duration}</span>
  ${r.carControl === "on" ? `<span class="clock">${icon("car")}${t("carControl")}</span>` : ""}
  ${badge}
  ${r.scheduledOpen ? `<span class="tag motion">${icon("clock")}OPENED</span>` : r.blocked === "held" ? `<span class="tag motion">${icon("pin")}GeoTrigger</span>` : ""}</div>
  ${r.error && r.error !== "OK" ? `<div class="note alert">${icon("alert")}${esc(r.error)}</div>` : ""}
  ${reason ? `<div class="note">${icon(paused ? "pause" : "restart")}${reason}</div>` : ""}
  ${info && !r.pauseUntil && !(reason && ["autoBlocked", "obstacle"].some((k) => info === t(k))) && info !== t(r.state) && info !== t("autoOff") && info !== t("scheduled") ? `<div class="note">${icon("info")}${esc(info)}</div>` : ""}
  ${r.blockers?.length ? `<small>${esc(r.blockers.join(", "))}</small>` : ""}
  ${sync ? `<div class="note">${icon("alert")}${t("syncGate")}</div>` : ""}
  ${guide ? `<div class="note" role="status">${icon("info")}${t(guide)}</div>` : ""}
  ${sync ? pulseControl(r, t) : ""}
  ${sync || guide ? `<div class="actions"><button type="button" data-guide="${esc(r.id)}">${t(guide ? calibrated ? "done" : "cancel" : "calibrate")}</button></div>` : ""}
  <div class="actions">${(gate ? ["open", "stop", "close"] : ["close", "open"])
    .map((a) => {
      const k = gate ? a : a === "open" ? "unlock" : "bolt";
      const preferred = !sync && a === suggested && available(a);
      return `<button type="button" data-entry="${esc(r.id)}" data-action="${a}" ${!r.id || r.pauseUntil || (sync && !available(a)) ? "disabled" : preferred ? "data-preferred" : ""}>${r.type === "door" && !r.closed ? "" : icon(k === "bolt" ? "lock" : k)}${t(k)}</button>`;
    })
    .join("")}</div>`;
}
export function cameraChoices(ids, selected, t, states = {}) {
  const cameras = [...new Set([...selected, ...ids.filter(id => id.startsWith("camera."))])];
  if (!cameras.length) return "";
  return `<details><summary>${icon("camera")} ${t("cameras")}</summary>${cameras.map(id =>
    `<label class="setting toggle"><span>${esc(states[id]?.attributes?.friendly_name || id)}</span><input type="checkbox" data-camera-id="${esc(id)}" ${selected.includes(id) ? "checked" : ""}></label>`
  ).join("")}</details>`;
}

export function cameraModeKey(user, entry) {
  return "auto_entry.cameraMode." + JSON.stringify([user, entry]);
}

export function card(r, t, admin = false, editable = admin, compact = false) {
  const gate = r.type === "gate",
    safe = r.closed && (gate || r.lock === "locked") && !r.moving;
  const working =
    r.moving || ["locking", "unlocking", "opening"].includes(r.lock);
  const tone =
    r.state === "unknown"
      ? "neutral"
      : working
        ? "motion"
        : safe
          ? "safe"
          : r.lock === "jammed" || r.closed === false
            ? "alert"
            : "";
  const warning = doorAlert(r);
  const warningText = warning === "open" ? "doorOpen" :
    r.closed === true ? "doorUnlocked" : "lockReleased";
  const hideLock = r.type === "door" && !r.closed;
  const mark = working
    ? "spinner"
    : safe
      ? "shield"
      : r.state === "unknown"
        ? "info"
        : !hideLock && r.lock === "unlocked"
          ? "unlock"
          : r.type;
  const lock = r.lock === "open" ? "opened" : r.lock || "unknown";
  const progress = gate && r.percent != null
    ? ` data-gate="${esc(r.id || r.type)}" data-position="${Number(r.percent)}" data-direction="${esc(r.state)}"${r.visualTarget != null ? ` data-target="${Number(r.visualTarget)}"` : ""}` : "";
  return `<div class="ae"${warning ? ` data-door-alert="${warning}"` : ""}${progress}><div class="headline">${icon(r.type)}<strong>${esc(r.name)}</strong>
 ${compact && r.cameras?.length ? `<button class="gear" type="button" data-camera="${esc(r.id)}" title="${t("cameras")}" aria-label="${t("cameras")}">${icon("camera")}</button>` : ""}
 ${admin ? `<button class="gear" title="${t("settings")}" aria-label="${t("settings")}" data-settings="${esc(r.id)}">${icon("gear")}</button>` : ""}</div>
 ${compact ? `<div class="stage" data-stage="${esc(r.id)}">${entrance(r, t)}${gate && r.percent != null && r.percent > 0 && r.percent < 100 ? `<span class="percent" data-percent>${Number(r.percent)}%</span>` : ""}</div>` : entrance(r, t)}
 ${warning ? `<div class="door-warning" role="status">${icon(warning === "open" ? "door" : "unlock")}<span>${t(warningText)}</span></div>` :
 compact ? "" : `<div class="metric"><span class="tag ${tone}">${icon(mark)}${t(gate || working || r.lock === "jammed" ? r.state : r.closed == null ? "unknown" : r.closed ? "closed" : "opened")}</span>
 ${gate ? `<b>${t("percent")} · <span data-percent>${r.percent == null ? "—" : r.percent + "%"}</span></b>` : `<b>${hideLock ? "" : icon(r.lock === "locked" ? "lock" : r.lock === "unlocked" ? "unlock" : "info")}${t("lock")} · ${t(lock)}</b>`}</div>`}
 ${gate && !compact ? `<div class="bar"><div style="transform:scaleX(${(r.percent ?? 0) / 100})"></div></div>` : ""}
 ${controls(r, t)}
 ${pauseControl(r, t, editable)}
 ${r.feedback ? `<div role="status" class="note ${r.feedback.failure ? "alert" : ""}">${icon(r.feedback.failure ? "alert" : "info")}${["waitingLock", "noLock", "noUnlock"].includes(r.feedback.message) ? esc(t("sent")) + " · " : ""}${esc(t(r.feedback.message))}</div>` : ""}</div>`;
}
class AutoEntry extends HTMLElement {
  constructor() {
    super();
    this.feedback = new Map();
    this.guides = new Set();
    this.cameraModes = new Map();
    this.attachShadow({ mode: "open" });
    this.onVisibility = () => { if (document.hidden) this.closePreview(); };
    this.shadowRoot.addEventListener("keydown", event => {
      if (event.key === "Escape" && this.preview) this.closePreview();
    });
    this.shadowRoot.addEventListener("click", async (event) => {
      const btn = event.target.closest("button");
      if (!btn || btn.disabled) return;
      if (btn.dataset.camera) {
        if (this.preview?.entry === btn.dataset.camera) this.closePreview();
        else this.openPreview(btn.dataset.camera);
        return;
      }
      if (btn.dataset.hideShot) return this.closePreview();
      if (btn.dataset.mode && this.preview) {
        this.setCameraMode(this.preview.entry, btn.dataset.mode);
        return;
      }
      if (btn.dataset.nextCamera && this.preview) {
        const {entry, page, cameras} = this.preview;
        this.openPreview(entry, (page + 1) % Math.ceil(cameras.length / 2));
        return;
      }
      if (btn.dataset.guide) {
        const id = btn.dataset.guide;
        if (!this.guides.delete(id)) this.guides.add(id);
        this.render();
        return;
      }
      if (btn.dataset.pause) {
        const entry = btn.dataset.entry;
        btn.disabled = true;
        try {
          await this.h.callWS({ type: "auto_entry/preferences", entry, pause: btn.dataset.pause === "today" ? "today" : btn.dataset.pause === "true" });
        } catch {
          btn.disabled = false;
          this.feedback.set(entry, { message: "error", failure: true, deadline: Date.now() + 5000 });
          this.render();
        }
      } else if (btn.dataset.settings) {
        await this.openSettings(btn.dataset.settings);
      } else if (btn.dataset.action) {
        const { entry, action } = btn.dataset;
        const row = this.view?.statuses.find((r) => r.id === entry);
        if (!row || (btn.dataset.confirm && !confirm(btn.dataset.confirm))) return;
        if (this.feedback.get(entry)?.pending && action !== "stop" && btn.dataset.phase !== "stop") return;
        const gate = row.type === "gate";
        const cmd = {
          action,
          initial: row.lock,
          message: "sending",
          pending: true,
          deadline: Date.now() + (gate ? 45000 : 15000),
        };
        this.feedback.set(entry, cmd);
        this.render();
        try {
          await execute(this.h, btn);
          if (!cmd.pending || this.feedback.get(entry) !== cmd) return;
          cmd.message = gate ? "sent" : "waitingLock";
          cmd.deadline = Date.now() + 15000;
        } catch (err) {
          cmd.message = commandProblem(err);
        }
        this.updateFeedback();
      }
    });
  }
  cameraMode(entry) {
    const key = cameraModeKey(this.h?.user?.id, entry);
    try {
      return (this.cameraModes.get(key) ?? localStorage.getItem(key)) === "slow" ? "slow" : "live";
    } catch { return this.cameraModes.get(key) || "live"; }
  }
  setCameraMode(entry, mode) {
    const key = cameraModeKey(this.h?.user?.id, entry);
    try {
      localStorage.setItem(key, mode);
      this.cameraModes.delete(key);
    } catch { this.cameraModes.set(key, mode); }
    if (this.preview?.entry === entry && this.preview.mode !== mode)
      this.openPreview(entry, this.preview.page);
  }
  closePreview() {
    const preview = this.preview;
    if (!preview) return;
    this.preview = null;
    clearInterval(preview.timer);
    preview.observer.disconnect();
    preview.element.remove();
    for (const feed of preview.feeds) {
      feed.controller?.abort();
      if (feed.url) URL.revokeObjectURL(feed.url);
    }
  }
  // The card HTML is repainted when the motor changes state. Keep players
  // mounted outside that subtree so a status update never restarts video.
  positionPreview() {
    const p = this.preview;
    if (!p) return;
    const stage = [...this.content.querySelectorAll("[data-stage]")].find(el => el.dataset.stage === p.entry);
    if (!stage) return this.closePreview();
    if (p.stage !== stage) {
      if (p.stage) p.observer.unobserve(p.stage);
      p.stage = stage;
      p.observer.observe(stage);
    }
    const box = stage.getBoundingClientRect(), frame = this.frame.getBoundingClientRect();
    Object.assign(p.element.style, {
      left: (box.left-frame.left)+"px", top: (box.top-frame.top)+"px",
      width: box.width+"px", height: box.height+"px",
    });
  }
  openPreview(entry, page = 0) {
    this.closePreview();
    const row = this.view?.statuses?.find(r => r.id === entry);
    if (!this.view?.connected || !row?.cameras?.length || document.hidden) return;
    const cameras = [...row.cameras];
    const ids = cameras.slice(page*2, page*2+2);
    if (!ids.length || ids.some(id => !/^camera\.[a-z0-9_]+$/.test(id))) return;
    const t = translate(this.h.locale?.language || this.h.language);
    const mode = this.cameraMode(entry);
    const element = document.createElement("div");
    element.className = "camera-overlay";
    element.setAttribute("role","dialog");
    element.setAttribute("aria-label",t("cameras")+" · "+row.name);
    const feeds = ids.map(id => {
      const pane = document.createElement("div");
      pane.className = "camera-pane";
      const name = this.h.states[id]?.attributes?.friendly_name || id;
      pane.innerHTML = `<span role="status">…</span><small>${esc(name)}</small>`;
      element.append(pane);
      return {id, name, pane, status:pane.firstElementChild, label:pane.lastElementChild};
    });
    element.insertAdjacentHTML("beforeend", `<div class="camera-tools">
      <button data-mode="live" aria-pressed="${mode==="live"}">${t("liveCamera")}</button>
      <button data-mode="slow" aria-pressed="${mode==="slow"}">${t("slowCamera")}</button>
      ${cameras.length>2 ? `<button data-next-camera="1" aria-label="${t("nextCamera")}">${page+1}/${Math.ceil(cameras.length/2)} ›</button>` : ""}
      <button data-hide-shot="1" aria-label="${t("hideShot")}">×</button></div>`);
    const observer = new ResizeObserver(() => this.positionPreview());
    const p = this.preview = {entry, page, mode, cameras, feeds, element, observer};
    this.frame.append(element);
    observer.observe(this.frame);
    this.positionPreview();
    if (this.preview !== p) return;
    element.querySelector("[data-hide-shot]").focus({preventScroll:true});
    if (mode === "live") this.startLive(p,t);
    else {
      const refresh = () => {
        if (this.preview === p && !document.hidden)
          for (const feed of feeds) this.updateStill(p,feed,t);
      };
      refresh();
      p.timer = setInterval(refresh,5000);
    }
  }
  async startLive(p,t) {
    let timeout;
    try {
      if (!customElements.get("ha-camera-stream")) {
        // Load HA's lazy camera module without mounting a second player.
        const helpers = await window.loadCardHelpers();
        if (this.preview !== p) return;
        helpers.createCardElement({type:"picture-entity",entity:p.feeds[0].id,camera_view:"live"});
        await Promise.race([customElements.whenDefined("ha-camera-stream"),
          new Promise((_,reject)=>{timeout=setTimeout(reject,8000);})]);
      }
      if (this.preview !== p) return;
      for (const feed of p.feeds) {
        const state = this.h.states[feed.id];
        if (!state || state.state === "unavailable") {
          feed.status.textContent = t("liveError");
          continue;
        }
        const player = feed.player = document.createElement("ha-camera-stream");
        Object.assign(player,{hass:this.h,stateObj:state,muted:true,controls:false,fitMode:"contain"});
        feed.status.textContent = "";
        feed.pane.prepend(player);
      }
    } catch {
      for (const feed of p.feeds) feed.status.textContent = t("liveError");
    } finally { clearTimeout(timeout); }
  }
  async updateStill(p,feed,t) {
    if (feed.controller || this.preview !== p) return;
    const controller = feed.controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),15000);
    try {
      const response = await this.h.fetchWithAuth("/api/camera_proxy/"+feed.id,
        {cache:"no-store",signal:controller.signal});
      if (!response.ok) throw Error();
      const blob = await response.blob();
      if (this.preview !== p) return;
      if (!blob.size || !/^image\/(jpeg|png|webp|avif)$/i.test(blob.type)) throw Error();
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.src = url;
      img.alt = feed.name;
      try { await img.decode(); } catch { URL.revokeObjectURL(url); throw Error(); }
      if (this.preview !== p) { URL.revokeObjectURL(url); return; }
      feed.img?.remove();
      if (feed.url) URL.revokeObjectURL(feed.url);
      feed.url = url;
      feed.img = img;
      feed.pane.prepend(img);
      feed.label.textContent = new Date().toLocaleTimeString()+" · "+feed.name;
      feed.status.textContent = "";
    } catch {
      if (this.preview !== p) return;
      feed.img?.remove();
      feed.label.textContent = feed.name;
      feed.status.textContent = t("shotError");
    } finally {
      clearTimeout(timeout);
      feed.controller = null;
    }
  }
  async openSettings(entry) {
    if (!this.h?.user?.is_admin || this.editor?.open) return;
    const row = this.view?.statuses?.find((r) => r.id === entry);
    if (!row) return;
    const t = translate(this.h.locale?.language || this.h.language);
    const dialog = document.createElement("dialog");
    this.editor = dialog;
    dialog.dataset.entry = entry;
    dialog.className = "options";
    dialog.innerHTML = `<form class="ae">
      <header><span class="emblem">${icon(row.type)}</span>
      <div><small>${t("settings")}</small><strong id="entry-title">${esc(row.name)}</strong></div>
      <button class="gear" type="button" aria-label="${t("cancel")}">✕</button></header>
      <main><div role="status">…</div></main></form>`;
    dialog.setAttribute("aria-labelledby", "entry-title");
    this.shadowRoot.append(dialog);
    dialog.onclose = () => dialog.remove();
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.showModal();
    const form = dialog.querySelector("form");
    const note = form.querySelector('[role="status"]');
    const request = { type: "auto_entry/preferences", entry };
    let prefs;
    try {
      prefs = await this.h.callWS(request);
      if (!dialog.open) return;
      if (!prefs?.revision) throw { code: "unknown_command" };
    } catch (err) {
      note.textContent = t(err.code === "unknown_command" ? "missingCommand" : "error");
      return;
    }
    const toggle = (name, label, active, symbol) =>
      `<label class="setting toggle">${icon(symbol)}${label}<input type="checkbox" role="switch" name="${name}" ${active ? "checked" : ""}></label>`;
    const pretty = (slug) => esc(slug.replaceAll("_", " ").replace(/^./, c => c.toUpperCase()));
    const sources = prefs.sources.map((id) => {
      const pair = prefs.geo.find((g) => g.id === id);
      const mode = !pair ? "off" : pair.disabled ? "close" : "both";
      const names = { off: t("off"), both: t("open") + " + " + t("close"), close: t("close") };
      const source = id.slice(7, -13);
      const device = /^(car|tracker)_(.+)_place_(.+)$/.exec(source);
      const group = source.startsWith("place_");
      const car = device?.[1] === "car";
      const title = pretty(device ? device[2] : group ? source.slice(6) : source);
      const subtitle = device ? t(car ? "geoCar" : "geoTracker") + " · " + pretty(device[3])
        : group ? t("groupDevices") : "";
      return `<label class="setting" title="${esc(source)}">${icon(car ? "car" : device ? "person" : "pin")}
        <span class="source"><strong>${title}</strong><small>${subtitle}</small></span>
        <select data-source="${esc(id)}">${Object.entries(names)
          .map(([key, text]) => `<option value="${key}" ${mode === key ? "selected" : ""}>${text}</option>`).join("")}</select></label>`;
    });
    const system = this.localName === "auto-entry-system";
    const scale = prefs.duration % 60 === 0 ? 60 : 1;
    note.textContent = !system && prefs.systemDisabled ? t("systemOff") : "";
    const main = form.querySelector("main");
    main.insertAdjacentHTML("beforeend", `
      ${system ? toggle("system", "AutoEntry", !prefs.systemDisabled, "settings") : ""}
      ${toggle("enabled", t("control"), !prefs.disabled, "power")}
      <div data-pulse-settings hidden></div>
      ${cameraChoices(Object.keys(this.h.states ?? {}), prefs.cameras ?? [], t, this.h.states)}
      <label class="setting camera-mode">${icon("camera")}<span class="source">${t("localCamera")}</span>
        <select name="cameraMode"><option value="live">${t("liveCamera")}</option><option value="slow">${t("slowCamera")}</option></select>
      </label>
      ${toggle("carControl", t("carControl"), prefs.carControl !== false, "car")}
      <small>${t("carHint")}</small>
      ${toggle("timer", t("autoClose"), !prefs.autocloseDisabled, "clock")}
      <div class="timing"><label for="delay">${t("delayLabel")}</label>
        <span><button type="button" data-step="-1" aria-label="−">${icon("minus")}</button>
        <input id="delay" type="number" inputmode="numeric" name="delay" required min="1" max="${86400/scale}" step="1" value="${prefs.duration/scale}">
        <button type="button" data-step="1" aria-label="+">${icon("add")}</button>
        <select name="unit" aria-label="${t("duration")}"><option value="60" ${scale===60?"selected":""}>min</option><option value="1" ${scale===1?"selected":""}>s</option></select></span>
      </div>
      <div class="hint" hidden>${t("zoneHint")}</div>
      <div class="sources"><strong>GeoTrigger</strong>
      ${sources.join("") || `<small>${t("unassigned")}</small>`}
      ${sources.length ? `<details><summary>${t("geoHelp")}</summary>
        <small>${t("geoChoice")}</small><small>${t("geoBothHint")} ${t("geoCloseHint")}</small>
        ${row.type !== "gate" ? `<small>${t("geoLockHint")}</small>` : ""}
        <small>${prefs.sources.map(id => esc(id.slice(7,-13))).join("<br>")}</small>
      </details><small class="active-warning" hidden>${t("activeHint")}</small>` : ""}</div>`);
    form.insertAdjacentHTML("beforeend", `<footer><div role="alert"></div>
      <div class="actions"><button type="button">${t("cancel")}</button><button type="submit" data-preferred>${t("save")}</button></div></footer>`);
    setupJourneys(form, prefs.geo, row.type === "gate", t);
    const { delay, unit, enabled, timer, cameraMode } = form.elements;
    cameraMode.value = this.cameraMode(entry);
    let serverChanged = false;
    for (const event of ["input","change","click"]) form.addEventListener(event, e => {
      if (event === "click" ? e.target.closest("button[data-step]") : e.target !== cameraMode)
        serverChanged = true;
    });
    function updateOptions() {
      form.querySelector(".camera-mode").hidden = !form.querySelector("[data-camera-id]:checked");
      form.querySelector(".hint").hidden = enabled.checked;
      form.querySelector(".timing").hidden = !timer.checked;
      if (!timer.checked && !delay.validity.valid) {
        unit.value = String(scale);
        delay.max = 86400 / scale;
        delay.value = prefs.duration / scale;
      }
      delay.disabled = !timer.checked;
      unit.options[0].disabled = unit.value === "1" && delay.valueAsNumber % 60 !== 0;
      unit.disabled = !delay.validity.valid;
      const warning = form.querySelector(".active-warning");
      if (warning) warning.hidden = !enabled.checked || ![...form.querySelectorAll("[data-source]")]
        .some(el => el.value !== "off" && (prefs.disabled || !el.selectedOptions[0].defaultSelected));
    }
    unit.onchange = () => {
      const seconds = delay.valueAsNumber * (unit.value === "1" ? 60 : 1);
      delay.max = 86400 / Number(unit.value);
      delay.value = seconds / Number(unit.value);
    };
    for (const btn of form.querySelectorAll("[data-step]"))
      btn.onclick = () => {
        delay.stepUp(Number(btn.dataset.step));
        updateOptions();
      };
    form.oninput = updateOptions;
    form.onchange = updateOptions;
    updateOptions();
    this.refreshPulseSettings();
    form.querySelector("footer .actions button").onclick = () => dialog.close();
    form.onsubmit = async (event) => {
      event.preventDefault();
      const save = form.querySelector('[type="submit"]');
      if (save.disabled) return;
      const fields = form.elements;
      const changes = {
        revision: prefs.revision,
        cameras: [...form.querySelectorAll("[data-camera-id]:checked")].map(el => el.dataset.cameraId),
        disabled: !fields.enabled.checked,
        autocloseDisabled: !fields.timer.checked,
        carControl: fields.carControl.checked,
        duration: delay.valueAsNumber * Number(unit.value),
        geo: [...form.querySelectorAll("[data-source]")].filter(el => el.value !== "off")
          .map(readSource),
      };
      if (system) changes.systemDisabled = !fields.system.checked;
      save.disabled = true;
      try {
        if (serverChanged)
          await this.h.callWS({ ...request, changes });
        this.setCameraMode(entry, cameraMode.value);
        dialog.close();
      } catch (err) {
        form.querySelector('[role="alert"]').textContent = t(err.code === "conflict" ? "settingsConflict" : "error");
        save.disabled = false;
      }
    };
  }
  refreshPulseSettings() {
    if (!this.editor?.open) return;
    const slot = this.editor.querySelector("[data-pulse-settings]");
    if (!slot) return;
    const id = this.editor.dataset.entry;
    const row = this.view?.connected && this.view.statuses?.find(r => r.id === id);
    const t = translate(this.h.locale?.language || this.h.language);
    const html = pulseControl(row, t);
    slot.hidden = !html;
    const feedback = this.feedback.get(id);
    const content = html + (feedback ? `<small role="status">${esc(t(feedback.message))}</small>` : "");
    if (slot.innerHTML !== content) slot.innerHTML = content;
  }
  updateFeedback() {
    const now = Date.now();
    let changed = false;
    for (const [id, cmd] of this.feedback) {
      if (!cmd.pending) {
        if (now >= cmd.deadline) {
          this.feedback.delete(id);
          changed = true;
        }
        continue;
      }
      if (cmd.message === "sending") {
        if (now < cmd.deadline) continue;
        cmd.message = "noReply";
      }
      if (cmd.message === "waitingLock") {
        const row = this.view?.statuses?.find((r) => r.id === id);
        cmd.message = lockResult(
          row?.lock,
          now >= cmd.deadline,
          cmd.action,
          cmd.initial,
        );
      }
      if (cmd.message !== "waitingLock") {
        cmd.pending = false;
        cmd.failure = !["sent", "unlocked", "locked"].includes(cmd.message);
        cmd.deadline = now + (cmd.failure ? 20000 : 4000);
      }
      changed ||= cmd.shown !== cmd.message;
      cmd.shown = cmd.message;
    }
    if (changed) this.render();
  }
  setConfig(config) {
    this.config = config;
    this.render();
  }
  set hass(value) {
    if (this.h?.user?.id !== value.user?.id) {
      this.editor?.close();
      this.feedback.clear();
      this.guides.clear();
      this.closePreview();
      this.view = null;
      this.render();
    }
    this.h = value;
    for (const feed of this.preview?.feeds ?? []) {
      if (feed.player) {
        feed.player.hass = value;
        feed.player.stateObj = value.states[feed.id];
      }
    }
    this.start();
  }
  connectedCallback() {
    document.addEventListener("visibilitychange", this.onVisibility);
    this.start();
  }
  disconnectedCallback() {
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.closePreview();
    this.editor?.close();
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
        if (JSON.stringify(this.view) !== JSON.stringify(result)) {
          this.view = result;
          this.updateFeedback();
          this.render();
        }
      }
    };
    poll();
    this.timer = setInterval(() => {
      this.updateFeedback();
      for (const clock of this.shadowRoot.querySelectorAll("[data-due]")) {
        const seconds = Math.max(
          0,
          Math.ceil((Number(clock.dataset.due) - Date.now()) / 1000),
        );
        clock.textContent = seconds + " s";
        clock.closest(".clock").classList.toggle("alert", seconds <= 10);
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
    const preview = this.preview;
    if (preview && (problem || !rows.some(r => r.id === preview.entry &&
        JSON.stringify(r.cameras) === JSON.stringify(preview.cameras)))) this.closePreview();
    this.refreshPulseSettings();
    const admin = this.h?.user?.is_admin;
    if (!this.content) {
      this.content = document.createElement("div");
      this.frame = document.createElement("div");
      this.frame.className = "camera-frame";
      this.frame.append(this.content);
      this.shadowRoot.append(this.frame);
    }
    paint(
      this.content,
      `<style>${cardCss}ha-card{display:block}p{padding:16px}</style><ha-card>${
        problem
          ? `<p>${t(problem)}</p>`
          : rows
              .map((r) => {
                const timestamp = Date.parse(
                  this.h.states?.["sensor.auto_entry_" + r.id + "_autoclose_at"]
                    ?.state,
                );
                const autoAt =
                  r.autoAt && Math.abs(timestamp - r.autoAt) < 1000
                    ? timestamp
                    : r.autoAt;
                const feedback = this.feedback.get(r.id);
                return card({ ...r, guided:this.guides.has(r.id), autoAt, feedback }, t, admin, admin, true);
              })
              .join("")
      }${c.show_version === true || rows.some(r => r.needsSync) ? `<small style="display:block;text-align:right;padding:0 16px 10px;color:var(--secondary-text-color)">${t("cardVersion")} 0.3.17 · ${t("integrationVersion")} ${esc(v?.version || "—")} · AutoEntry ${esc(v?.appVersion || "—")}</small>` : ""}</ha-card>`,
    );
    if (this.preview) this.positionPreview();
  }
  getCardSize() {
    return (
      Math.max(
        1,
        this.localName === "auto-entry-system"
          ? this.view?.statuses?.length || 1
          : 1,
      ) * 7
    );
  }
}
customElements.define("auto-entry-system", AutoEntry);
customElements.define("auto-entry-zone", class extends AutoEntry {});
