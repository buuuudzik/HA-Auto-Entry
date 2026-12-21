const blank = "-".repeat(96);
export function checkedWeek(days) {
  if (!Array.isArray(days) || days.length !== 7 ||
      !days.every(day => typeof day === "string" && /^[O-]{96}$/.test(day)))
    throw Error("Invalid weekly schedule");
  return days.slice();
}
export function weekClock(zone) {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone:zone, weekday:"short", hour:"2-digit", minute:"2-digit", hourCycle:"h23",
  });
  let minute, slot;
  return now => {
    const key=Math.floor(now/60000);
    if (minute !== key) {
      const parts=Object.fromEntries(format.formatToParts(now).map(p=>[p.type,p.value]));
      slot={day:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].indexOf(parts.weekday),
            quarter:Number(parts.hour)*4+Math.floor(Number(parts.minute)/15)};
      minute=key;
    }
    return slot;
  };
}
export const clock = q => String(Math.floor(q / 4)).padStart(2,"0") + ":" + String(q % 4 * 15).padStart(2,"0");
export function ranges(day) {
  return [...day.matchAll(/O+/g)].map(({0:run,index}) =>
    ({start:index, end:index + run.length, action:"OPENED"}));
}
export function weekEditor(root, entry, entries, t, esc) {
  const days = entry.control?.week?.slice() ?? Array(7).fill(blank);
  const names = days.map((_,i) => new Date(2024,0,1+i).toLocaleDateString(document.documentElement.lang,{weekday:"long"}));
  const sources = [entry,...entries.filter(x=>x.id !== entry.id && x.control?.week)];
  const opts = values => values.map((v,i)=>`<option value="${i}">${esc(v)}</option>`).join("");
  const times = Array.from({length:97},(_,i)=>clock(i));
  root.innerHTML = `<summary>${t("week")} <small></small></summary>
    <div class="planner">
      <small>${t("weekHint")}</small>
      <div class="axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
      <div class="days"></div>
      <strong class="dayTitle"></strong>
      <div class="periods"></div>
      <div class="times"><label>${t("weekFrom")}<select class="from">${opts(times.slice(0,96))}</select></label>
      <label>${t("weekTo")}<select class="to">${opts(times.slice(1))}</select></label></div>
      <div class="paint">${["OPENED",t("clearSlots")].map((v,i)=>`<button type="button" data-fill="${"O-"[i]}">${v}</button>`).join("")}</div>
      <details class="copyDay"><summary>${t("copyDay")}</summary>
        <label>${t("weekFrom")}<select class="source">${opts(sources.map(x=>x.name || t("name")))}</select></label>
        <select class="origin" aria-label="${t("copyDay")}">${opts(names)}</select>
        <button type="button"></button>
      </details>
      <button type="button" class="undo">${t("undoWeek")}</button>
    </div>`;
  const get = selector => root.querySelector(selector);
  const from = get(".from"), to = get(".to"), undo = get(".undo");
  const history = [];
  let day = (new Date().getDay()+6)%7;
  from.selectedIndex=32;
  to.selectedIndex=63;
  from.onchange = () => { if (to.selectedIndex < from.selectedIndex) to.selectedIndex=from.selectedIndex; };
  to.onchange = () => { if (from.selectedIndex > to.selectedIndex) from.selectedIndex=to.selectedIndex; };
  function render() {
    get("summary small").textContent = days.filter(v=>v!==blank).length + " / 7";
    get(".days").innerHTML = days.map((v,i) =>
      `<button type="button" aria-label="${names[i]}" aria-pressed="${day===i}" data-day="${i}">
        <span>${names[i].slice(0,3)}</span><span class="track">${ranges(v).map(({start,end,action})=>
        `<i class="${action}" title="${clock(start)} – ${clock(end)} · ${action}" style="left:${start/96*100}%;width:${(end-start)/96*100}%"></i>`).join("")}</span></button>`).join("");
    get(".dayTitle").textContent=names[day];
    get(".periods").innerHTML=ranges(days[day]).map(({start,end,action})=>
      `<button type="button" data-start="${start}" data-end="${end}"><b class="${action}">${action}</b> ${clock(start)} – ${clock(end)}</button>`).join("") || `<small>${t("noSlots")}</small>`;
    get(".copyDay button").textContent=t("replaceDay")+" · "+names[day];
    undo.hidden=!history.length;
  }
  function change(value) {
    if (value===days[day]) return;
    history.push([day, days[day]]);
    days[day]=value;
    render();
  }
  root.onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    const {day:index,fill,start,end}=button.dataset;
    if (index != null) {
      day=Number(index);
      render();
    } else if (start != null) {
      from.selectedIndex=Number(start);
      to.selectedIndex=Number(end)-1;
    } else if (fill) {
      const a=from.selectedIndex,b=to.selectedIndex+1;
      change(days[day].slice(0,a)+fill.repeat(b-a)+days[day].slice(b));
    } else if (button===undo) {
      const [i,previous]=history.pop();
      day=i;
      days[i]=previous;
      render();
    } else if (button===get(".copyDay button")) {
      const i=get(".source").selectedIndex;
      change((i ? sources[i].control.week : days)[get(".origin").selectedIndex]);
    }
  };
  render();
  return () => days.some(v=>v!==blank) ? checkedWeek(days) : undefined;
}

// Search for the first minute of the next local date, including 23/25-hour days.
export function nextMidnight(now, zone) {
  if (!zone) throw Error("Home Assistant time zone unavailable");
  const calendar = new Intl.DateTimeFormat("en-GB", {timeZone:zone});
  const today = calendar.format(now);
  let lo = Math.floor(now/60000), hi = lo + 36*60;
  while (hi-lo > 1) {
    const mid = Math.floor((lo+hi)/2);
    if (calendar.format(mid*60000) === today) lo=mid;
    else hi=mid;
  }
  return hi*60000;
}
