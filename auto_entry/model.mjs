import { controls } from "./control.mjs";
const types = ["gate", "door", "wicket"];
export const sources = (e) => [e.contact, e.type === "gate" ? e.lamp : e.lock];
export function validate(data) {
  if (
    !Array.isArray(data?.entries) ||
    data.entries.length > 150 ||
    typeof data.widgetsAdminOnly !== "boolean" ||
    !["auto", "en", "pl", "de", "es", "fr", "it", "pt"].includes(data.language)
  )
    throw Error("Invalid configuration");
  const ids = new Set();
  const switches = new Set();
  const actuators = new Set();
  const entries = data.entries.map((e) => {
    const { id, type, name, contact, closedWhen } = e;
    if (
      typeof id !== "string" ||
      !/^[a-z0-9][a-z0-9_]{0,59}$/.test(id) ||
      ids.has(id) ||
      !types.includes(type) ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 80 ||
      !["on", "off", "closed", "open", "true", "false", "1", "0"].includes(
        closedWhen,
      )
    )
      throw Error("Invalid or duplicate entry");
    ids.add(id);
    const item = { id, type, name: name.trim(), contact, closedWhen };
    if (e.cameras !== undefined) {
      if (!Array.isArray(e.cameras) || e.cameras.some(id =>
          typeof id !== "string" || !/^camera\.[a-z0-9_]+$/.test(id)))
        throw Error("Invalid cameras");
      if (e.cameras.length) item.cameras = [...new Set(e.cameras)];
    }
    if (type === "gate") {
      for (const k of ["openSeconds", "closeSeconds"]) {
        if (e[k] != null && (!Number.isFinite(e[k]) || e[k] < 1 || e[k] > 3600))
          throw Error("Invalid travel time");
        item[k] = e[k] ?? null;
      }
      item.lamp = e.lamp;
    } else {
      if (e.lock === "lock.all" || !/^lock\./.test(e.lock))
        throw Error("Expected lock entity");
      item.lock = e.lock;
    }
    if (
      sources(item).some(
        (k) =>
          typeof k !== "string" ||
          !/^[a-z][a-z0-9_]*\.[a-z0-9_]+$/.test(k) ||
          k.startsWith("sensor.auto_entry_"),
      ) ||
      contact === item.lamp ||
      contact === item.lock
    )
      throw Error("Invalid source entity");
    if (e.control != null) item.control = controls(e.control, type === "gate");
    // A zone named "drive_autoclose" would otherwise share drive's timer switch.
    for (const suffix of [
      "",
      "_autoclose",
      ...(item.control?.geo ?? []).map((g) => "_geo_" + g.id.slice(7, -13)),
    ]) {
      const key = id + suffix;
      if (switches.has(key) || key.length > 226)
        throw Error("Conflicting switch ID");
      switches.add(key);
    }
    if (item.control && !item.control.disabled) {
      const outputs =
        type === "gate"
          ? ["cover", "cycle", "open", "close", "stop"].map(
              (k) => item.control[k],
            )
          : [item.lock];
      for (const output of outputs.filter(Boolean)) {
        if (actuators.has(output) || output === contact || output === item.lamp)
          throw Error("Conflicting actuator");
        actuators.add(output);
      }
    }
    return item;
  });
  if (data.disabled !== undefined && typeof data.disabled !== "boolean")
    throw Error("Invalid global switch");
  return {
    ...(data.disabled !== undefined ? { disabled: data.disabled } : {}),
    language: data.language,
    widgetsAdminOnly: data.widgetsAdminOnly,
    entries,
  };
}
const opposite = {
  on: "off",
  off: "on",
  closed: "open",
  open: "closed",
  true: "false",
  false: "true",
  1: "0",
  0: "1",
};
export function closedState(e, raw) {
  return raw === e.closedWhen
    ? true
    : raw === opposite[e.closedWhen]
      ? false
      : null;
}
export function lockState(closed, raw) {
  const lock = [
    "locked",
    "unlocked",
    "jammed",
    "locking",
    "unlocking",
    "opening",
    "open",
  ].includes(raw)
    ? raw
    : "unknown";
  const state =
    closed === null
      ? "unknown"
      : !closed
        ? "opened"
        : lock === "locked"
          ? "locked"
          : lock === "unlocked"
            ? "unlocked"
            : lock === "unknown"
              ? "closed"
              : lock === "open"
                ? "unlocked"
                : lock;
  return { closed, lock, state };
}
const windowMs = 3000;
// Do not round a non-terminal position to either end stop.
const rounded = (p) =>
  p == null
    ? null
    : p === 0 || p === 100
      ? p
      : Math.max(1, Math.min(99, Math.round(p)));
const validLamp = (v) =>
  typeof v === "string" && !["unknown", "unavailable", ""].includes(v);
export class Gate {
  constructor(entry, learned = {}, learn = () => {}) {
    this.e = entry;
    this.learned = learned;
    this.learn = learn;
    this.percent = null;
    this.closed = null;
    this.lamp = null;
  }
  duration(direction) {
    return direction === "opening"
      ? (this.e.openSeconds ?? this.learned.open)
      : (this.e.closeSeconds ?? this.learned.close);
  }
  // A command is only a prediction. Wait for a fresh lamp edge before reporting motion.
  command(action, now) {
    if (action === "pulse") {
      // A raw pulse carries no evidence of direction, even at an estimated 0%.
      this.expected = this.candidate = this.nextDirection = this.left = null;
      this.percent = null;
      return;
    }
    if (action === "stop") {
      if (this.run) this.run.interrupted = true;
      this.expected = null;
      this.candidate = null;
    } else if (
      this.run &&
      this.run.direction !== (action === "open" ? "opening" : "closing")
    ) {
      // A directional input can reverse a running motor without a quiet interval.
      // The lamp alone cannot confirm the new direction.
      this.run.direction = "moving";
      this.run.interrupted = true;
      this.candidate = null;
      this.nextDirection = null;
    } else if (!this.run) {
      this.nextDirection = null;
      this.expected = {
        direction: action === "open" ? "opening" : "closing",
        until: now + 5000,
      };
    }
  }
  estimate(end) {
    const run = this.run;
    const seconds = this.duration(run.direction);
    if (
      !seconds ||
      run.origin == null ||
      run.direction === "moving" ||
      end <= run.start
    )
      return null;
    const delta = (100 * Math.max(0, end - run.start)) / (1000 * seconds);
    // A calculated position alone must never confirm a closed gate.
    return run.direction === "opening"
      ? Math.min(99, Math.max(0, run.origin - delta))
      : Math.max(1, Math.min(99, run.origin + delta));
  }
  finish() {
    const { start, last, direction, interrupted, origin } = this.run;
    this.nextDirection =
      this.e.control?.cycle && !this.closed
        ? direction === "opening"
          ? "closing"
          : direction === "closing"
            ? "opening"
            : null
        : null;
    const elapsed = (last - start) / 1000;
    this.percent = this.closed ? 100 : this.estimate(last);
    if (
      !interrupted &&
      origin === 100 &&
      direction === "opening" &&
      !this.closed &&
      elapsed >= 1 &&
      elapsed <= 3600
    ) {
      const t = this.duration(direction);
      this.candidate = !t || elapsed >= t * 0.98 ? elapsed : null;
      if (this.candidate && t) this.percent = 0;
    } else if (
      !interrupted &&
      direction === "closing" &&
      this.closed &&
      this.candidate &&
      elapsed >= 1 &&
      elapsed <= 3600
    ) {
      // With no open limit the first uninterrupted round trip is an estimate.
      const close = ((this.hit ?? last) - start) / 1000;
      if (
        close >= 1 &&
        close <= 3600 &&
        (!this.learned.open || this.candidate > this.learned.open) &&
        (!this.e.openSeconds || !this.e.closeSeconds)
      ) {
        this.learned = { open: this.candidate, close };
        this.learn(this.learned);
      }
      this.candidate = null;
    } else this.candidate = null;
    this.run = null;
    this.hit = null;
    this.left = null;
  }
  update(closed, lamp, now, changedAt) {
    const valid = validLamp(lamp);
    if (closed === null || !valid) {
      this.run = null;
      this.expected = null;
      this.nextDirection = null;
      this.candidate = null;
      this.hit = null;
      this.closed = null;
      this.lamp = null;
      this.percent = null;
      this.left = null;
      return {
        state: "unknown",
        percent: closed ? 100 : null,
        closed,
        moving: null,
      };
    }
    const edge = lamp !== this.lamp;
    const at = Math.min(now, changedAt ?? now);
    const recent =
      edge && now - at < windowMs && (this.lamp !== null || changedAt != null);
    // A stale change cannot continue a run across a pause.
    if (this.run && (recent ? at : now) - this.run.last >= windowMs)
      this.finish();
    if (this.closed === true && !closed) this.left = now;
    if (recent) {
      if (!this.run) {
        const direction =
          closed ||
          this.closed === true ||
          (this.left != null && now - this.left < windowMs)
            ? "opening"
            : this.expected?.until >= now
              ? this.expected.direction
              : (this.nextDirection ??
                (this.percent === 0 || this.candidate ? "closing" : "moving"));
        const origin =
          direction === "opening" &&
          (closed ||
            this.closed === true ||
            (this.left != null && now - this.left < windowMs))
            ? 100
            : (this.percent ?? (this.candidate ? 0 : null));
        this.run = { start: at, direction, origin };
        this.expected = null;
        this.nextDirection = null;
      }
      this.run.last = at;
    }
    if (closed) {
      if (this.run && this.closed === false) this.hit = now;
      this.percent = 100;
      this.left = null;
      if (!this.run) {
        this.candidate = null;
        this.nextDirection = null;
      }
    } else if (this.closed === true && !this.run) this.percent = null;
    this.closed = closed;
    this.lamp = lamp;
    if (this.run) {
      const percent = closed ? 100 : this.estimate(now);
      return {
        state: this.run.direction,
        closed,
        moving: true,
        percent: rounded(percent),
      };
    }
    return {
      state: closed
        ? "closed"
        : this.percent === 0
          ? "opened"
          : this.percent == null
            ? "not_closed"
            : "partial",
      closed,
      moving: false,
      percent: rounded(this.percent),
    };
  }
}
