import { checkAlerts, mobileAlerts } from "./mobile.mjs";
import { checkedWeek } from "./web/week.js";
import { vehicleSource, journeyDefaults, checkedJourney } from "./web/journey.js";
import { translate } from "./web/locale.js";

export function controls(raw, gate) {
  const c = {};
  for (const key of ["disabled", "autocloseDisabled"]) {
    if (typeof raw[key] !== "boolean") throw Error("Invalid switch");
    c[key] = raw[key];
  }
  if (raw.week !== undefined) c.week = checkedWeek(raw.week);
  if (raw.carControl !== undefined && typeof raw.carControl !== "boolean")
    throw Error("Invalid car control");
  c.carControl = raw.carControl !== false;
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
  c.blocks = raw.blocks.map(
    ({ id, mode, value, seconds, autoOnly, inversed = false }) => {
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
        typeof inversed !== "boolean" ||
        (id.startsWith("event.") && mode !== "pulse")
      )
        throw Error("Invalid blocker");
      return { id, mode, value: value.trim(), seconds, autoOnly, inversed };
    },
  );
  if (
    !Array.isArray(raw.notify) ||
    raw.notify.length > 32 ||
    raw.notify.some(
      (x) => typeof x !== "string" || !/^notify\.[a-z0-9_]+$/.test(x),
    )
  )
    throw Error("Invalid notification service");
  if (raw.mobileAlerts !== undefined) c.mobileAlerts = checkAlerts(raw.mobileAlerts);
  c.notify = [...new Set(raw.notify)];
  if (!Array.isArray(raw.geo) || raw.geo.length > 32)
    throw Error("Invalid GeoTrigger list");
  const seen = new Set();
  c.geo = raw.geo.map(({ id, disabled, rules }) => {
    if (
      typeof id !== "string" ||
      !/^sensor\.[a-z0-9_]+_open_request$/.test(id) ||
      seen.has(id) ||
      typeof disabled !== "boolean"
    )
      throw Error("Invalid GeoTrigger pair");
    seen.add(id);
    if (rules !== undefined && vehicleSource(id))
      return { id, disabled, rules: checkedJourney(rules, gate) };
    return { id, disabled };
  });
  return c;
}
export const defaults = () => ({
  disabled: true,
  autocloseDisabled: true,
  carControl: true,
  duration: 60,
  blocks: [],
  notify: [],
  geo: [],
});
// A shared place may relay a car even when its current request has no event.
const carInput = id => /^sensor\.(?:car|place)_/.test(id);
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
  if (action === "stop" && !r.moving) return;
  if (action === "open" && ["opening", "opened"].includes(r.state)) return;
  if (action === "close" && (r.closed || r.state === "closing")) return;
  if (c.cover) return service(c.cover, action + "_cover");
  // Directional inputs can be used independently of the cyclic contact.
  const id = c[action] || c.cycle;
  if (!id) return;
  const cmd = service(id, id.startsWith("switch.") ? "turn_on" : "press");
  if (c[action] || action === "stop") return cmd;
  if (r.moving) {
    if (r.state === "moving") return;
    return { ...cmd, reverse: true };
  }
  if ((r.closed ? "open" : m.next) === action) return cmd;
}

// Pulse age comes from the source, never from polling time or unrelated attribute changes.
function blocking(rule, source, now, holds, index) {
  const raw = source?.state;
  if (raw == null || raw === "" || raw === "unknown" || raw === "unavailable")
    return true;
  const duration = rule.seconds * 1000;
  if (rule.id.startsWith("event.")) {
    // HA event entities carry their occurrence timestamp in the state.
    const event = Date.parse(raw);
    const stamp = Number.isFinite(event)
      ? event
      : Date.parse(source.last_changed);
    if (!Number.isFinite(stamp) || stamp > now) return true;
    const recent = now - stamp < duration;
    return rule.inversed ? !recent : recent && "pulse";
  }
  const v = String(raw).toLowerCase(),
    expected = rule.value.toLowerCase();
  const matches = ["on", "true"].includes(expected)
    ? active(v)
    : ["off", "false"].includes(expected)
      ? inactive(v)
      : String(raw) === rule.value;
  const match = rule.inversed ? !matches : matches;
  if (rule.mode === "level") {
    if (match) {
      holds.set(index, Infinity);
      return "level";
    }
    if (holds.get(index) === Infinity) holds.set(index, now + duration);
  } else if (match) {
    const stamp = Date.parse(source.last_changed);
    if (!Number.isFinite(stamp)) return true;
    holds.set(index, Math.max(holds.get(index) ?? 0, stamp + duration));
  }
  return (
    now < (holds.get(index) ?? 0) && (rule.mode === "pulse" ? "pulse" : "tail")
  );
}

export function controller(ha, log = () => {}) {
  const memory = new Map();
  const call = (data) => ha.call("call_service", data);
  const alerts = mobileAlerts(call,log);
  function update(e, r, states, now, config, language, learnedClose, tracker) {
    const c = e.control ?? defaults();
    // Adjusting the timer must not replay a held GeoTrigger request.
    const key = JSON.stringify([
      { ...e, cameras: undefined, control: { ...c, duration: null, autocloseDisabled: null, carControl: null } },
      !!config.disabled,
    ]);
    let m = memory.get(e.id);
    if (m?.key !== key) {
      // Changing a switch does not erase the last observed travel direction.
      const next =
        tracker?.nextDirection === "closing"
          ? "close"
          : tracker?.nextDirection === "opening"
            ? "open"
            : null;
      m?.notice?.clear();
      m = { key, next };
      memory.set(e.id, m);
    }
    if (m.duration !== c.duration) m.at = null;
    m.duration = c.duration;
    const state = (id) => states.get(id)?.state;
    r.disabled = !!config.disabled || c.disabled;
    r.autocloseDisabled = c.autocloseDisabled;
    r.duration = c.duration;
    const paused = r.pauseUntil > now;
    const slot = r.slot;
    delete r.slot;
    const planned = !paused && !r.disabled && slot &&
      c.week?.[slot.day]?.[slot.quarter] === "O";
    if (planned) r.scheduledOpen = true;
    if (paused) {
      m.trip = null;
      m.attempt = null;
      m.pending = null;
    }
    const carOff = c.carControl === false;
    r.carControl = !c.geo.some(g=>carInput(g.id)) ? "unconfigured" :
      carOff || r.disabled || paused ? "off" : "on";
    if (carOff && m.trip) {
      log(e.id,"GeoTrigger.cancel",{action:m.trip.action,reason:"carControl"});
      m.trip = null;
    }
    m.mutedCars ??= new Map();
    m.ignored ??= new Set();
    let open = false,
      close = false,
      missing = false;
    const gate = e.type === "gate";
    const levelClose = [];
    let vehicleHold = false, otherHolder = false, geoBusy = false;
    const readyToResume = r.closed === true && !r.moving && (gate ? r.state === "closed" : r.lock === "locked");
    m.seen ??= new Map();
    for (const g of c.geo) {
      const a = state(g.id),
        b = state(closeId(g.id));
      const attributes = states.get(g.id)?.attributes;
      const event = attributes?.auto_entry;
      const token = event ? event.kind + ":" + event.time : "";
      if (carInput(g.id)) {
        // Keep observing while disabled, but never let a muted request acquire
        // priority, block a manual command or reset the independent timer.
        if (carOff) {
          m.mutedCars.set(g.id,{token,open:active(a),close:active(b)});
          m.seen.set(g.id,token);
          continue;
        }
        const muted=m.mutedCars.get(g.id);
        if (muted) {
          if (inactive(a)) muted.open=false;
          if (inactive(b)) muted.close=false;
          const fresh=token && token!==muted.token;
          const held=(muted.open && active(a)) || (muted.close && active(b));
          if (!fresh && held) continue;
          if (fresh || (!muted.open && !muted.close)) m.mutedCars.delete(g.id);
        }
      }
      // An assigned source can reset the timer without moving this entrance.
      geoBusy ||= active(a) || active(b);
      missing ||=
        (!g.disabled && !active(a) && !inactive(a)) ||
        (!active(b) && !inactive(b));
      const vehicle = vehicleSource(g.id);
      // A reconnect or a newly added sensor only establishes a baseline.
      const last = m.seen.get(g.id);
      if (vehicle) {
        if (active(a) || inactive(a)) m.seen.set(g.id, token);
        else m.seen.delete(g.id);
      }
      // Do not replay a level that was asserted during the pause.
      for (const [id, value] of [[g.id, a], [closeId(g.id), b]]) {
        if (inactive(value)) m.ignored.delete(id);
        else if (paused && active(value)) m.ignored.add(id);
      }
      if (paused) continue;
      if (!vehicle || (!event && gate && !g.rules)) {
        open ||= !g.disabled && active(a) && !m.ignored.has(g.id);
        if (active(b) && !m.ignored.has(closeId(g.id))) {
          close = true;
          levelClose.push(g.id);
        }
        continue;
      }
      if (event && last != null && token !== last) m.ignored.delete(g.id);
      if (m.ignored.has(g.id)) continue;
      // Never infer an unlock from a generic gate OPEN or a restored HA snapshot.
      if (!event || attributes.geo_trigger !== true || !m.seen.has(g.id)) continue;
      if (gate && active(a) && event.otherResumed && !g.disabled) otherHolder = true;
      if (["vacant","unreliable"].includes(event.kind)) {
        if (m.trip?.source === g.id && m.trip.vehicle === event.vehicle) {
          log(e.id, "GeoTrigger.cancel", { action:m.trip.action, reason:event.kind });
          m.trip = null;
        }
        if (gate && active(a) && event.otherOpen && !g.disabled) otherHolder = true;
        continue;
      }
      if (event.kind === "inside") {
        if (token !== last && m.trip?.source === g.id &&
            (m.trip.kind === "departure" || m.trip.action === "open")) {
          log(e.id, "GeoTrigger.cancel", { action: m.trip.action, reason: "inside" });
          m.trip = null;
        }
        // Another vehicle can still hold the gate; never send OPEN for this arrival.
        if (gate && active(a) && event.otherOpen && !g.disabled) otherHolder = true;
        continue;
      }
      const rules = g.rules ?? journeyDefaults(gate);
      const resumed = event.kind === "resumedArrival";
      const action = rules[resumed ? "arrival" : event.kind];
      if (gate && active(a) && !g.disabled) {
        if (event.otherOpen || (action === "open" && !resumed)) vehicleHold = true;
        if (resumed && action === "open") otherHolder = true;
      }
      if (last == null || token === last || r.disabled ||
          !Number.isFinite(event.time) || event.time > now + 2000 ||
          now - event.time > 10000 || !["open", "close", "none"].includes(action)) continue;
      // Attribute-only events also restart the full interval when both levels are low.
      m.at = null;
      const wait = event.kind === "departure" && action === "close" ? rules.delay : 0;
      log(e.id, "GeoTrigger.event", { source:g.id, kind:event.kind, gear:event.gear,
        action:g.disabled && action === "open" ? "none" : action, wait });
      if (action === "open" && g.disabled) {
        if (m.trip?.action === "close") m.trip = null;
        continue;
      }
      if (action === "none") {
        if (resumed || event.kind === "arrival" || event.kind === "D") m.trip = null;
        continue;
      }
      if (action === "open" && resumed && !readyToResume) {
        if (m.trip?.action === "close") m.trip = null;
        continue;
      }
      m.trip = { action, time:event.time, source: g.id, vehicle: event.vehicle, kind: event.kind, resumed, due: now + wait * 1000,
        expires: now + (action === "open" ? 5000 : (wait + 60) * 1000) };
      m.closeSince = null;
      m.stoppedRequest = null;
    }
    const requests = c.geo.map(({ id, disabled }) => carOff && carInput(id) ?
      {id,open:"disabled",close:"disabled"} : ({
      id,
      open: disabled ? "disabled" : (state(id) ?? "missing"),
      close: state(closeId(id)) ?? "missing",
    }));
    const inputs = JSON.stringify(requests);
    if (inputs !== m.inputs) {
      m.inputs = inputs;
      log(e.id, requests.length ? "GeoTrigger" : "GeoTrigger.unassigned", { requests });
    }
    // A released OPEN only allows the normal quiet-time countdown to start.
    // A car event is a single command. Its release never generates the opposite
    // action (in particular, parking must not immediately relock the door).
    if (planned) open = true;
    if (m.trip && (r.disabled || missing || now >= m.trip.expires ||
        (m.trip.action === "close" && (open || vehicleHold || otherHolder ||
          (r.closed && (gate ? !r.moving : r.lock === "locked")))) ||
        (m.trip.action === "open" && (m.trip.resumed ? !readyToResume :
          gate ? ["opening", "opened"].includes(r.state) : r.lock !== "locked" || !r.closed)))) {
      log(e.id, "GeoTrigger.cancel", { action:m.trip.action });
      m.trip = null;
    }
    open ||= vehicleHold || m.trip?.action === "open";
    close = !!(close || m.trip?.action === "close");
    if (m.trip?.due > now) r.departureAt = m.trip.due;
    const priority = open ? "open" : close ? "close" : null;
    if (m.stoppedRequest !== priority) m.stoppedRequest = null;
    m.holds ??= new Map();
    // Fail-safe blocks return true without claiming a detection.
    let detection;
    r.detectionSources = c.blocks.map(({ id }) => id);
    const blockers = c.blocks.filter((rule, index) => {
      const source = states.get(rule.id);
      const phase = blocking(rule, source, now, m.holds, index);
      if (typeof phase === "string") {
        const motion =
          ["motion", "occupancy", "presence"].includes(
            source?.attributes?.device_class,
          ) || /(?:motion|occupancy|presence|ruch|pir\b|pir_)/i.test(rule.id);
        if (motion && phase !== "tail") r.motionDetected = true;
        if (!detection || phase === "level" || detection.phase === "tail")
          detection = { phase, motion };
      }
      return phase;
    });
    r.blocked = open || otherHolder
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
    if (m.alert?.update(r,now)) m.alert = null;
    const secured = r.closed && (gate || r.lock === "locked");
    if (r.state === "unknown" || (r.closed && !r.moving)) m.next = null;
    else if (r.moving)
      m.next =
        r.state === "opening" ? "close" : r.state === "closing" ? "open" : null;
    if (r.moving) m.stepStartUntil = null;
    if (m.pending) {
      const p = m.pending;
      if (!r.moving) p.stopped = true;
      const expired = now >= p.expires;
      if (
        (priority && priority !== p.action) ||
        expired ||
        r.disabled ||
        r.state === "unknown" ||
        r.state === "moving" ||
        (r.moving && p.stopped) ||
        (p.action === "close" &&
          (r.blocked || r.closed || (!p.token && r.autoBlocked))) ||
        (!p.token && !(p.action === "open" ? open : close))
      ) {
        m.pending = null;
        if (!p.token && p.action === "close" && r.autoBlocked)
          m.closeSent = false;
        if (expired) {
          m.commandErrorUntil = now + 30000;
        }
      }
    }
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
    const closeEnabled = c.mobileAlerts?.close && !r.disabled && !paused;
    function clearProblem() {
      m.notice?.clear();
      m.notice = null;
    }
    function warnClose(reason) {
      if (!closeEnabled || m.warned || memory.get(e.id)!==m) return;
      m.warned = true;
      m.notice = alerts.closeProblem(e,t("alertClose")+" · "+reason,now,r.autoAt ?? m.at);
    }
    m.warnClose = () => warnClose(t("commandError"));
    if (secured || open || !closeEnabled) {
      m.confirmClose = null;
      m.warned = false;
      clearProblem();
    }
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
      for (const id of c.notify.filter(id => !closeEnabled ||
          ![...c.mobileAlerts.android,...c.mobileAlerts.ios].includes(id)))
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
    // A cyclic switch must actually have released. HA button states, in
    // contrast, can legitimately be "unknown" until the first press.
    const relay = c.cycle && state(c.cycle);
    const relayIssue = !c.cycle ? null :
      !relay || relay === "unavailable" ? "cycleOffline" :
      c.cycle.startsWith("switch.") && relay !== "off"
        ? relay === "on" ? "relayHeld" : "cycleOffline" : null;
    const uncertain = gate && c.cycle && !c.close && r.moving === false &&
      r.closed === false && !m.next;
    const noAutoDirection = gate && c.cycle && !c.close &&
      (relayIssue || m.next !== "close");
    const eligible = !(
      noAutoDirection ||
      paused ||
      r.disabled ||
      c.autocloseDisabled ||
      secured ||
      !stable ||
      geoBusy ||
      priority ||
      m.pending ||
      missing ||
      m.attempt ||
      m.failed ||
      now < m.cooldown
    );
    if (detection) r.detection = detection;
    const previousDeadline = m.at;
    if (eligible && detection) {
      detection.timer = detection.phase === "level" ? "paused" : "reset";
      m.restart = detection.motion ? "motion" : "signal";
    } else if (!eligible || r.autoBlocked) m.restart = null;
    if (!eligible || r.autoBlocked || r.blocked) m.at = null;
    else {
      m.at ??= now + c.duration * 1000;
      if (m.restart) r.restartedBy = m.restart;
    }
    const actions = {};
    const ready = (cmd) => {
      const id = cmd.service_data.entity_id;
      if (id === c.cycle && relayIssue) return false;
      return (
        state(id) !== "unavailable" &&
        !(id.startsWith("switch.") && state(id) === "on")
      );
    };
    if (m.pending) {
      // A second STOP cancels the queued restart without pulsing a stationary gate.
      actions.stop = {
        ...service(
          c.cycle,
          c.cycle.startsWith("switch.") ? "turn_on" : "press",
        ),
        cancel: true,
      };
    } else {
      for (const a of ["open", "stop", "close"]) {
        const cmd = target(e, r, m, a);
        if (!cmd || !ready(cmd)) continue;
        if (
          a === "stop" || cmd.reverse
            ? !(now < m.stopUntil)
            : !(now < m.cooldown)
        )
          actions[a] = cmd;
      }
    }
    function reserve(a, token, source = "manual") {
      const cmd = actions[a];
      if (!cmd) throw Error("Action blocked");
      const step = a === "step" || a === "recover";
      if (step) a = cmd.stepAction;
      if (a !== "open" || cmd.reverse) m.alert = null;
      if (a === "stop") {
        m.stoppedRequest = priority;
        m.trip = null;
      }
      if (cmd.cancel) {
        m.pending = null;
        m.at = null;
        return cmd;
      }
      m.commandErrorUntil = 0;
      m.cooldown = now + 1500;
      m.at = null;
      m.failed = false;
      m.attempt = null;
      if (cmd.reverse) {
        m.pending = {
          token, source,
          action: a,
          after: now + 3000,
          expires: now + 30000,
        };
      }
      const physical = cmd.reverse ? "stop" : a;
      if (step && physical !== "stop") m.stepStartUntil = now + 5000;
      if (closeEnabled) {
        clearProblem();
        m.warned = false;
        m.confirmClose = physical === "close" ? now + c.mobileAlerts.seconds*1000 : null;
      }
      if (physical === "open" && !m.alert) m.alert = alerts.start(e,r,now,source,t);
      tracker?.command(physical, now);
      if (physical === "stop") m.stopUntil = now + 3000;
      else if (cmd.service_data.entity_id === c.cycle) m.next = null;
      return cmd;
    }
    function resume(action, id, token) {
      const p = m.pending;
      if (!p || p.action !== action || token !== p.token || id !== c.cycle)
        throw Error("Cancelled");
      if (r.moving || now < p.after) return { waiting: true };
      const cmd = target(e, r, m, action);
      m.pending = null;
      if (
        !cmd ||
        !ready(cmd) ||
        cmd.reverse ||
        cmd.service_data.entity_id !== id
      ) {
        m.commandErrorUntil = now + 30000;
        throw Error("Unsafe restart");
      }
      actions[action] = cmd;
      return reserve(action, token, p.source);
    }
    m.resume = resume;
    function dispatch(cmd, action, source) {
      const details = { action, source, service: cmd.service, target: cmd.service_data.entity_id };
      log(e.id, "command.sent", details);
      const attempt = m.alert, confirmation = m.confirmClose;
      const result = call(cmd);
      result.then(
        () => log(e.id, "command.accepted", details),
        () => {
          if (confirmation && m.confirmClose === confirmation) warnClose(t("commandError"));
          if (attempt && m.alert === attempt && memory.get(e.id) === m) attempt.fail();
          log(e.id, "command.failed", details);
        },
      );
      return result;
    }
    if (m.pending && !m.pending.token && m.pending.acknowledged) {
      try {
        const action = m.pending.action;
        const cmd = resume(action, c.cycle, undefined);
        if (!cmd.waiting) {
          void dispatch(cmd, action, "resume").catch(() => {
            m.commandErrorUntil = Date.now() + 30000;
          });
        }
      } catch {
        m.commandErrorUntil = now + 30000;
      }
      if (!m.pending) for (const a of Object.keys(actions)) delete actions[a];
    }
    function send(a, auto = false) {
      const cmd = reserve(a, undefined, planned ? "schedule" : "geo");
      if (m.trip?.action === a && !cmd.reverse) m.trip = null;
      for (const key of Object.keys(actions)) delete actions[key];
      if (auto)
        m.attempt =
          now +
          1000 *
            Math.max(
              30,
              (e.closeSeconds ?? learnedClose ?? (gate ? 60 : 20)) + 10,
            );
      const { reverse, ...physical } = cmd;
      const pending = m.pending;
      void dispatch(physical, a, auto ? "timer" : planned ? "schedule" : "GeoTrigger")
        .then(() => {
          if (reverse && m.pending === pending) pending.acknowledged = true;
        })
        .catch((err) => {
          if (reverse && m.pending === pending) m.pending = null;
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
    if (open && !r.disabled && !m.stoppedRequest) {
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
      }
    } else {
      m.stopped = false;
      if (
        close &&
        !m.stoppedRequest &&
        !r.disabled &&
        !secured &&
        !r.blocked &&
        !r.autoBlocked &&
        !m.closeSent
      ) {
        m.closeSince ??= now;
        if (!r.departureAt && !(m.trip && gate && r.moving) &&
            now - m.closeSince >= 1000 && actions.close) {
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
    function errorMessage() {
      if (m.failed) return t("failed");
      if (now < m.commandErrorUntil) return t("commandError");
      if (r.state === "unknown" || r.lock === "unknown") return t("noInput");
      if (r.lock === "jammed") return t("jammed");
      if (missing) return t("missing");
      if (lost) return t("lostBlock");
      if (r.disabled) return "OK";
      if (gate && !c.close && !c.cover && !c.cycle) return t("noOutput");
      if (gate && relayIssue) return t(relayIssue);
      if (uncertain) return t("uncertain");
      return "OK";
    }
    function activity() {
      if (config.disabled) return "systemOff";
      if (c.disabled) return "zoneOff";
      if (paused) return "automationPaused";
      if (m.pending) return m.pending.action === "open" ? "reopen" : "reclose";
      if (m.stoppedRequest) return "geoStopped";
      if (planned) return "weekActive";
      if (r.blocked) return r.blocked;
      if (r.autoBlocked) return "autoBlocked";
      if (m.attempt) return "waiting";
      if (
        gate &&
        c.cycle &&
        m.next === "open" &&
        !r.moving &&
        !r.closed &&
        !c.close &&
        close
      )
        return "nextOpen";
      if (r.departureAt) return "tripWaiting";
      if (close) return "geoClose";
      if (r.moving || secured) return r.state;
      if (!gate && !r.closed) return "leaf";
      if (gate && c.cycle && !c.close && m.next === "open") return "nextOpen";
      if (geoBusy && !c.autocloseDisabled) return "geoBusy";
      if (m.at) return "scheduled";
      if (
        gate &&
        c.cycle &&
        m.next === "close" &&
        !c.open &&
        r.state !== "opened"
      )
        return "nextClose";
      if (c.autocloseDisabled) return "autoOff";
      return r.state;
    }
    r.error = errorMessage();
    r.info = t(activity());
    if (closeEnabled && !secured && !open) {
      // A sustained obstacle can prevent the normal timer from even starting.
      const blocked = noAutoDirection || r.blocked || r.autoBlocked || (!gate && !r.closed) ||
        r.lock==="jammed" || r.state==="unknown" || missing;
      if (blocked && !c.autocloseDisabled && !geoBusy && !r.moving && !m.pending)
        m.blockDue ??= previousDeadline ?? now + c.duration*1000;
      else m.blockDue = null;
      const due = close && !r.departureAt && !m.stoppedRequest && !m.closeSent &&
        !r.moving && !m.pending && !(now < m.cooldown);
      const unconfirmed = m.confirmClose && (now >= m.confirmClose || r.lock==="jammed");
      if (unconfirmed || m.failed || (m.blockDue && now>=m.blockDue) ||
          (due && (blocked || !actions.close) && !m.confirmClose)) {
        const reason = r.lock==="jammed" ? "jammed" :
          r.closed == null || r.state==="unknown" || r.lock==="unknown" ? "noInput" :
          lost ? "lostBlock" : missing ? "missing" :
          r.autoBlocked ? "obstacle" : !gate && !r.closed ? "leaf" :
          relayIssue ? relayIssue : uncertain ? "uncertain" : gate && !c.close && !c.cover && !c.cycle ? "noOutput" :
          gate && state(c.close || c.cover || c.cycle)==="unavailable" ? "noInput" :
          unconfirmed || m.failed ? "alertUnconfirmed" : "noControl";
        const devices = r.blockers.length && ["lostBlock","obstacle"].includes(reason)
          ? " · "+r.blockers.join(", ") : "";
        warnClose(t(reason)+devices);
      }
      // A new timer may be armed after an obstacle disappears. Withdraw the
      // previous alert two seconds before the actual deadline, without retrying.
      const retry = r.autoAt ?? r.departureAt ?? (m.closeSince != null && actions.close && !m.closeSent && !blocked ? m.closeSince+1000 : null);
      m.notice?.reschedule(now,retry);
      if (m.notice && (now>=m.notice.expires || (retry && now>=retry-2000))) clearProblem();
    } else m.blockDue = null;
    // Only manual requests can repeat a directional command despite stale telemetry.
    // Never infer a different direction for a shared step-by-step relay.
    r.reasons = {};
    r.manualOnly = [];
    for (const a of gate ? ["open", "stop", "close"] : ["open", "close"]) {
      if (actions[a] && !(priority && a !== "stop")) continue;
      const direct = !gate
        ? service(e.lock, a === "open" ? "unlock" : "lock")
        : c.cover
          ? service(c.cover, a + "_cover")
          : c[a]
            ? service(c[a], c[a].startsWith("switch.") ? "turn_on" : "press")
            : null;
      if (config.disabled) r.reasons[a] = "systemOff";
      else if (c.disabled) r.reasons[a] = "zoneOff";
      else if (priority && a !== "stop") r.reasons[a] = planned ? "weekActive" : "geoPriority";
      else if (a === "close" && r.blocked) r.reasons[a] = r.blocked;
      else if (m.pending || now < (a === "stop" ? m.stopUntil : m.cooldown))
        r.reasons[a] = "commandBusy";
      else if (direct && ready(direct)) {
        actions[a] = direct;
        r.manualOnly.push(a);
      } else if (direct) r.reasons[a] = "noInput";
      else if (!c.cycle) r.reasons[a] = "noControl";
      else if (relayIssue) r.reasons[a] = relayIssue;
      else r.reasons[a] = "unsafePulse";
    }
    if (priority) {
      delete actions.open;
      delete actions.close;
    }
    if (gate) {
      const a = m.pending || r.moving ? "stop" : r.closed ? "open" :
        uncertain ? "pulse" :
        r.state === "opened" ? "close" : m.next || (c.cycle ? "pulse" : null);
      const cycle = !c.cover && c.cycle;
      const cmd = cycle && !m.pending
        ? service(cycle, cycle.startsWith("switch.") ? "turn_on" : "press")
        : actions[a];
      let reason;
      if (r.disabled) reason = config.disabled ? "systemOff" : "zoneOff";
      else if (r.state === "unknown" || r.closed == null) reason = "noInput";
      else if (a !== "stop" && priority) reason = planned ? "weekActive" : "geoPriority";
      // An undirected pulse can close the gate even when its direction is unknown.
      else if ((a === "close" || a === "pulse") && r.blocked) reason = r.blocked;
      else if (a === "pulse" && (r.autoBlocked || geoBusy || m.attempt))
        reason = r.autoBlocked ? "autoBlocked" : geoBusy ? "geoBusy" : "commandBusy";
      else if (!m.pending && (a === "stop"
        ? now < m.stopUntil
        : now < Math.max(m.cooldown ?? 0, m.stopUntil ?? 0, m.stepStartUntil ?? 0)))
        reason = "commandBusy";
      else if (!a) reason = "unsafePulse";
      else if (!cmd || (!cycle && r.manualOnly.includes(a)))
        reason = r.reasons[a] ?? "noControl";
      else if (!cmd.cancel && !ready(cmd))
        reason = cycle ? relayIssue || "cycleOffline" : "noInput";
      if (reason) r.reasons.step = reason;
      else actions.step = { ...cmd, stepAction: a };
    }
    if (paused) {
      for (const action of ["open","stop","close","step"]) {
        delete actions[action];
        r.reasons[action] = "automationPaused";
      }
    }
    // A stopped gate away from its limit can lose the relay sequence.
    // Re-evaluate this separate manual action on every reservation, including
    // after confirmation. Never infer a direction from the percentage.
    if (uncertain && actions.step && !relayIssue &&
        r.closed === false && r.moving === false && !r.blocked &&
        !r.autoBlocked && !geoBusy && !m.attempt && !m.pending &&
        ["opened", "not_closed", "partial"].includes(r.state)) {
      actions.recover = { ...actions.step, stepAction: "pulse" };
      r.manualOnly.push("recover");
    }
    if (gate && c.cycle) {
      r.cyclic = true;
      r.stepPhase = actions.step?.stepAction;
    }
    if (uncertain) {
      r.needsSync = true;
      if (!actions.recover) r.reasons.recover = r.reasons.step ||
        (r.autoBlocked ? "autoBlocked" : geoBusy ? "geoBusy" : "commandBusy");
    }
    m.blockedClose = () => {
      const reason = r.reasons.close;
      if (!secured && !open && !r.moving && !actions.close &&
          ["obstacle","missing","noControl","noInput","unsafePulse","cycleOffline","relayHeld"].includes(reason))
        warnClose(t(reason));
    };
    const status = {
      state: r.state,
      contact: state(e.contact) ?? "missing",
      ...(c.cycle ? {
        relay: relay ?? "missing", lamp: state(e.lamp) ?? "missing",
        next: m.next ?? "unknown", available: Object.keys(actions),
        recovery: actions.recover ? "ready" : r.reasons.recover,
      } : {}),
      lock: r.lock,
      info: r.info,
      error: r.error,
      blocked: r.blocked,
      blockers: r.blockers,
      autoAt: r.autoAt ? new Date(r.autoAt).toISOString() : null,
      carControl: r.carControl,
      scheduledOpen: !!planned,
      geoOpen: open && !planned,
      geoClose: close,
      geoBusy,
      departureAt: r.departureAt,
    };
    const snapshot = JSON.stringify(status);
    if (snapshot !== m.snapshot) {
      m.snapshot = snapshot;
      log(e.id, "status", status);
    }
    // Publish only pending intentions. Clearing one does not prove physical execution.
    if (m.trip) {
      const {source,time,action,vehicle,due,expires} = m.trip;
      r.geoWait = [{source,time,action,vehicle,due,expires}];
    } else if (levelClose.length && !m.closeSent && !secured && !m.stoppedRequest &&
               !open && !r.disabled && !paused) {
      r.geoWait = levelClose.map(source=>({source,action:"close"}));
    }
    r.actions = actions;
    m.reserve = reserve;
  }
  return {
    update,
    prune(entries) {
      for (const id of memory.keys())
        if (!entries.some((e) => e.id === id)) memory.delete(id);
    },
    stop: alerts.stop,
    blockedClose: id => memory.get(id)?.blockedClose?.(),
    commandFailed(id) {
      const m = memory.get(id);
      if (m) {
        if (m.confirmClose) m.warnClose();
        m.alert?.fail();
        m.pending = null;
        m.commandErrorUntil = Date.now() + 30000;
      }
    },
    reset: () => memory.clear(),
    reserve: (id, a, token) => memory.get(id).reserve(a, token),
    resume: (id, a, target, token) => memory.get(id).resume(a, target, token),
  };
}
