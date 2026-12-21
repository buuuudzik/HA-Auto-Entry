import { translate } from "./web/locale.js";

export function controls(raw, gate) {
  const c = {};
  for (const key of ["disabled", "autocloseDisabled"]) {
    if (typeof raw[key] !== "boolean") throw Error("Invalid switch");
    c[key] = raw[key];
  }
  c.duration = raw.duration;
  if (!Number.isInteger(c.duration) || c.duration < 1 || c.duration > 86400)
    throw Error("Invalid autoclose duration");
  if (gate) {
    for (const key of ["cover", "open", "close", "stop", "cycle"]) {
      const id = raw[key];
      if (!id) continue;
      if (
        typeof id !== "string" ||
        !(
          key === "cover"
            ? /^cover\.[a-z0-9_]+$/
            : /^(switch|button|input_button)\.[a-z0-9_]+$/
        ).test(id) ||
        id.includes(".auto_entry_") ||
        id.endsWith(".all")
      )
        throw Error("Invalid actuator");
      c[key] = id;
    }
    const ids = [c.cover, c.open, c.close, c.stop, c.cycle].filter(Boolean);
    if (new Set(ids).size !== ids.length || (c.cover && ids.length > 1))
      throw Error("Conflicting actuators");
  }
  if (!Array.isArray(raw.blocks) || raw.blocks.length > 32)
    throw Error("Invalid blockers");
  c.blocks = raw.blocks.map(({ id, mode, value, seconds, autoOnly }) => {
    if (
      typeof id !== "string" ||
      !/^[a-z][a-z0-9_]*\.[a-z0-9_]+$/.test(id) ||
      id.length > 255 ||
      !["level", "pulse"].includes(mode) ||
      typeof value !== "string" ||
      !value.trim() ||
      value.length > 255 ||
      !Number.isInteger(seconds) ||
      seconds < (mode === "pulse" ? 1 : 0) ||
      seconds > 86400 ||
      typeof autoOnly !== "boolean" ||
      (id.startsWith("event.") && mode !== "pulse")
    )
      throw Error("Invalid blocker");
    return { id, mode, value: value.trim(), seconds, autoOnly };
  });
  if (
    !Array.isArray(raw.notify) ||
    raw.notify.length > 32 ||
    raw.notify.some(
      (x) => typeof x !== "string" || !/^notify\.[a-z0-9_]+$/.test(x),
    )
  )
    throw Error("Invalid notification service");
  c.notify = [...new Set(raw.notify)];
  if (!Array.isArray(raw.geo) || raw.geo.length > 32)
    throw Error("Invalid GeoTrigger list");
  const seen = new Set();
  c.geo = raw.geo.map(({ id, disabled }) => {
    if (
      typeof id !== "string" ||
      !/^sensor\.[a-z0-9_]+_open_request$/.test(id) ||
      seen.has(id) ||
      typeof disabled !== "boolean"
    )
      throw Error("Invalid GeoTrigger pair");
    seen.add(id);
    return { id, disabled };
  });
  return c;
}
export const defaults = () => ({
  disabled: true,
  autocloseDisabled: true,
  duration: 60,
  blocks: [],
  notify: [],
  geo: [],
});
const closeId = (id) => id.replace(/_open_request$/, "_close_request");
const active = (v) => ["true", "on", "1"].includes(v);
const inactive = (v) => ["false", "off", "0"].includes(v);
const service = (id, action) => ({
  domain: id.split(".")[0],
  service: action,
  service_data: { entity_id: id },
});
function target(e, r, m, action) {
  const c = e.control;
  if (!c || r.disabled || r.closed == null || r.state === "unknown") return;
  if (action === "close" && (r.blocked || m.attempt)) return;
  if (e.type !== "gate") {
    if (action === "open" && r.lock === "locked")
      return service(e.lock, "unlock");
    if (action === "close" && r.closed && r.lock === "unlocked")
      return service(e.lock, "lock");
    return;
  }
  if (
    action === "stop"
      ? !r.moving
      : action === "close"
        ? r.closed || r.moving
        : r.state === "opened" || r.state === "opening"
  )
    return;
  if (c.cover) return service(c.cover, action + "_cover");
  if (
    !c[action] &&
    action !== "stop" &&
    (r.moving || (r.closed ? action !== "open" : action !== m.next))
  )
    return;
  const id = c[action] || c.cycle;
  if (id) return service(id, id.startsWith("switch.") ? "turn_on" : "press");
}

// Pulse age comes from the source, never from polling time or unrelated attribute changes.
function blocking(rule, source, now, holds, index) {
  const v = source?.state;
  if (!v || v === "unknown" || v === "unavailable") return true;
  const event = rule.id.startsWith("event.");
  const match =
    event ||
    (rule.value === "on" || rule.value === "true"
      ? active(v)
      : rule.value === "off" || rule.value === "false"
        ? inactive(v)
        : v === rule.value);
  const duration = rule.seconds * 1000;
  if (rule.mode === "level") {
    if (match) {
      holds.set(index, Infinity);
      return true;
    }
    if (holds.get(index) === Infinity) holds.set(index, now + duration);
  } else if (match) {
    const stamp = Date.parse(event ? v : source.last_changed);
    if (!Number.isFinite(stamp)) return true;
    holds.set(index, Math.max(holds.get(index) ?? 0, stamp + duration));
  }
  return now < (holds.get(index) ?? 0);
}

export function controller(ha) {
  const memory = new Map();
  const call = (data) => ha.call("call_service", data);
  function update(e, r, states, now, config, language, learnedClose) {
    const c = e.control ?? defaults();
    // Adjusting the timer must not replay a held GeoTrigger request.
    const key = JSON.stringify([
      { ...e, control: { ...c, duration: null, autocloseDisabled: null } },
      !!config.disabled,
    ]);
    let m = memory.get(e.id);
    if (m?.key !== key) memory.set(e.id, (m = { key }));
    if (m.duration !== c.duration) m.at = null;
    m.duration = c.duration;
    const state = (id) => states.get(id)?.state;
    r.disabled = !!config.disabled || c.disabled;
    r.autocloseDisabled = c.autocloseDisabled;
    r.duration = c.duration;
    let open = false,
      close = false,
      missing = false;
    for (const g of c.geo) {
      const a = state(g.id),
        b = state(closeId(g.id));
      open ||= !g.disabled && active(a);
      close ||= active(b);
      missing ||=
        (!g.disabled && !active(a) && !inactive(a)) ||
        (!active(b) && !inactive(b));
    }
    m.holds ??= new Map();
    const blockers = c.blocks.filter((rule, index) =>
      blocking(rule, states.get(rule.id), now, m.holds, index),
    );
    r.blocked = open
      ? "held"
      : missing
        ? "missing"
        : blockers.some((rule) => !rule.autoOnly)
          ? "obstacle"
          : null;
    r.autoBlocked = blockers.length > 0;
    r.blockers = blockers.map((rule) => rule.id);
    const t = translate(
      config.language === "auto" ? language : config.language,
    );
    const gate = e.type === "gate";
    const secured = r.closed && (gate || r.lock === "locked");
    if (r.state === "unknown") m.next = null;
    else if (r.closed && !r.moving) m.next = "open";
    else if (r.moving)
      m.next =
        r.state === "opening" ? "close" : r.state === "closing" ? "open" : null;
    if (
      secured ||
      open ||
      r.disabled ||
      (!gate && r.closed && m.leafOpen && m.failed)
    ) {
      m.attempt = null;
      m.failed = false;
    }
    m.leafOpen = !r.closed;
    function fail() {
      if (memory.get(e.id) !== m || !m.attempt) return;
      m.attempt = null;
      m.failed = true;
      const message = e.name + " — " + t("failed");
      const alert = {
        domain: "persistent_notification",
        service: "create",
        service_data: {
          title: "AutoEntry",
          message,
          notification_id: "auto_entry_" + e.id,
        },
      };
      void call(alert).catch(console.error);
      for (const id of c.notify)
        void call({
          domain: "notify",
          service: id.slice(7),
          service_data: { title: "AutoEntry", message },
        }).catch(console.error);
    }
    if (m.attempt && now >= m.attempt) fail();
    const stable = gate
      ? r.moving === false
      : r.lock === "unlocked" || r.lock === "jammed";
    if (
      r.disabled ||
      c.autocloseDisabled ||
      secured ||
      !stable ||
      r.autoBlocked ||
      r.blocked ||
      m.attempt ||
      m.failed ||
      now < m.cooldown
    )
      m.at = null;
    else m.at ??= now + c.duration * 1000;
    const actions = {};
    for (const a of ["open", "stop", "close"]) {
      const cmd = target(e, r, m, a);
      if (cmd && (a === "stop" ? !(now < m.stopUntil) : !(now < m.cooldown)))
        actions[a] = cmd;
    }
    function reserve(a) {
      if (!actions[a]) throw Error("Action blocked");
      m.commandErrorUntil = 0;
      m.cooldown = now + 1500;
      m.at = null;
      m.failed = false;
      m.attempt = null;
      if (actions[a].service_data.entity_id === c.cycle && a !== "stop")
        m.next = null;
      if (a === "stop") m.stopUntil = now + 3000;
      return actions[a];
    }
    function send(a, auto = false) {
      const cmd = reserve(a);
      for (const key of Object.keys(actions)) delete actions[key];
      if (auto)
        m.attempt =
          now +
          1000 *
            Math.max(
              30,
              (e.closeSeconds ?? learnedClose ?? (gate ? 60 : 20)) + 10,
            );
      void call(cmd).catch((err) => {
        if (auto) fail();
        else {
          m.commandErrorUntil = Date.now() + 30000;
          console.error(err);
        }
      });
    }
    if (!close || r.disabled || secured || open) m.closeSince = null;
    if (!open || r.disabled) m.openSent = false;
    if (open && secured && !m.secured) m.openSent = false;
    m.secured = secured;
    if (!close || open) m.closeSent = false;
    if (open && !r.disabled) {
      if (r.state === "opened" || r.state === "opening") m.stopped = false;
      if (r.state === "closing" && !m.stopped) m.openSent = false;
      if (
        r.state === "opening" ||
        r.state === "opened" ||
        (!gate && r.lock === "unlocked")
      )
        m.openSent = true;
      if (!m.openSent && actions.open) {
        send("open");
        m.openSent = true;
        m.stopped = true;
      } else if (
        !m.openSent &&
        gate &&
        r.state === "closing" &&
        c.cycle &&
        actions.stop &&
        !m.stopped
      ) {
        send("stop");
        m.stopped = true;
      }
    } else {
      m.stopped = false;
      if (close && !r.disabled && !secured && !r.blocked && !m.closeSent) {
        m.closeSince ??= now;
        if (now - m.closeSince >= 1000 && actions.close) {
          send("close");
          m.closeSent = true;
        }
      } else m.closeSince = null;
      if (m.at && now >= m.at) {
        if (actions.close) send("close", true);
        else {
          m.attempt = now;
          fail();
          m.at = null;
        }
      }
    }
    r.autoAt = m.at ?? null;
    r.failed = !!m.failed;
    const lost = blockers.some(
      (rule) =>
        !state(rule.id) || ["unknown", "unavailable"].includes(state(rule.id)),
    );
    const uncertain =
      gate &&
      c.cycle &&
      !c.close &&
      !r.moving &&
      !r.closed &&
      m.next !== "close";
    function errorMessage() {
      if (m.failed) return t("failed");
      if (now < m.commandErrorUntil) return t("commandError");
      if (r.state === "unknown" || r.lock === "unknown") return t("noInput");
      if (r.lock === "jammed") return t("jammed");
      if (missing) return t("missing");
      if (lost) return t("lostBlock");
      if (r.disabled) return "OK";
      if (gate && !c.close && !c.cover && !c.cycle) return t("noOutput");
      if (uncertain) return t("uncertain");
      return "OK";
    }
    function activity() {
      if (config.disabled) return "systemOff";
      if (c.disabled) return "zoneOff";
      if (r.blocked) return r.blocked;
      if (r.autoBlocked) return "autoBlocked";
      if (m.attempt) return "waiting";
      if (r.moving || secured) return r.state;
      if (!gate && !r.closed) return "leaf";
      if (close) return "geoClose";
      if (m.at) return "scheduled";
      if (c.autocloseDisabled) return "autoOff";
      return r.state;
    }
    r.error = errorMessage();
    r.info = t(activity());
    r.actions = actions;
    m.reserve = reserve;
  }
  return {
    update,
    prune(entries) {
      for (const id of memory.keys())
        if (!entries.some((e) => e.id === id)) memory.delete(id);
    },
    commandFailed(id) {
      const m = memory.get(id);
      if (m) m.commandErrorUntil = Date.now() + 30000;
    },
    reset: () => memory.clear(),
    reserve: (id, a) => memory.get(id).reserve(a),
  };
}
