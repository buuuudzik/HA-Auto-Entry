import { weekClock, nextMidnight } from "./web/week.js";
import { randomUUID } from "node:crypto";
import { controller, defaults } from "./control.mjs";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { Gate, sources, validate, closedState, lockState } from "./model.mjs";
const signature = (e) =>
  JSON.stringify([e.id, e.contact, e.closedWhen, e.lamp]);
export function createRuntime({ ha, file }) {
  const history = [];
  function log(id, event, details = {}) {
    const record = { time: new Date().toISOString(), id, event, ...details };
    history.unshift(record);
    if (history.length > 300) history.pop();
    console.info("[AutoEntry]", JSON.stringify(record));
  }
  const ctrl = controller(ha, log);
  let revision = randomUUID();
  let language = "en", localSlot, timeZone;
  let config = { entries: [], language: "auto", widgetsAdminOnly: false },
    pauses = new Map(),
    learned = {},
    connected = false,
    states = new Map(),
    rows = [],
    last = "",
    subscriptions = new Set(),
    gates = new Map();
  try {
    const saved = JSON.parse(readFileSync(file, "utf8"));
    config = validate(saved.config);
    pauses = new Map(Object.entries(saved.pauses ?? {}));
    learned = saved.learned ?? {};
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  function save(next = config, times = learned, deadlines = pauses) {
    const current = new Map(next.entries
      .filter(e => deadlines.get(e.id) > Date.now())
      .map(e => [e.id, deadlines.get(e.id)]));
    writeFileSync(
      file + ".tmp",
      JSON.stringify({ config: next, learned: times, pauses: Object.fromEntries(current) }),
      { mode: 0o600 },
    );
    renameSync(file + ".tmp", file);
    pauses = current;
  }
  function reset() {
    gates.clear();
    for (const e of config.entries)
      if (e.type === "gate") {
        const key = signature(e);
        gates.set(
          e.id,
          new Gate(e, learned[key], (times) => {
            learned[key] = times;
            try {
              save();
            } catch (err) {
              console.error(err.message);
            }
          }),
        );
      }
  }
  function view() {
    const entities = [];
    for (const r of rows) {
      const device = "auto_entry_" + r.id;
      const add = (kind, value) =>
        entities.push({
          device,
          name: r.name,
          type: r.type,
          id: "sensor." + device + "_" + kind,
          kind,
          value: kind === "autoclose_at" ? value : (value ?? "unavailable"),
        });
      add("status", r.state);
      if (r.type === "gate") add("percent_closed", r.percent);
      add("error", r.error);
      add("info", r.info);
      if (r.geoWait) entities.at(-1).geoWait = r.geoWait;
      add("autoclose_at", r.autoAt ? new Date(r.autoAt).toISOString() : null);
    }
    const settings = [];
    function setting(device, name, type, kind, value, suffix = kind) {
      const domain = kind === "duration" ? "number" : "switch";
      settings.push({
        device,
        name,
        type,
        kind,
        value,
        id: domain + "." + device + "_" + suffix,
      });
    }
    setting("auto_entry", "AutoEntry", "system", "disabled", !!config.disabled);
    for (const e of config.entries) {
      const d = "auto_entry_" + e.id,
        c = e.control ?? defaults();
      const push = (...args) => setting(d, e.name, e.type, ...args);
      push("disabled", c.disabled);
      push("car_control", c.carControl !== false);
      push("autoclose_disabled", c.autocloseDisabled);
      push("duration", c.duration, "autoclose_duration");
      for (const g of c.geo) {
        push(
          "geo_disabled",
          g.disabled,
          "geo_" + g.id.slice(7, -13) + "_disabled",
        );
        settings.at(-1).source = g.id.slice(7, -13);
      }
    }
    return { connected, entities, settings };
  }
  function refresh() {
    const now = Date.now();
    rows = config.entries.map((e) => {
      const entities = sources(e),
        closed = closedState(e, states.get(e.contact)?.state);
      const signal = states.get(entities[1]);
      const time = Date.parse(signal?.last_changed);
      const reading =
        e.type === "gate"
          ? gates
              .get(e.id)
              .update(
                closed,
                signal?.state,
                now,
                Number.isFinite(time) ? time : undefined,
              )
          : lockState(closed, signal?.state);
      if (pauses.get(e.id) <= now) {
        pauses.delete(e.id);
        log(e.id, "automation.expired");
      }
      const row = {
        ...(connected && e.control?.week && localSlot ? { slot: localSlot(now) } : {}),
        ...(pauses.has(e.id) ? { pauseUntil: pauses.get(e.id) } : {}),
        id: e.id,
        type: e.type,
        name: e.name,
        entities,
        cameras: e.cameras ?? [],
        ...reading,
        ...(e.type === "gate" && e.lamp
          ? {
              lamp: ["on", "true", "1"].includes(signal?.state)
                ? "lit"
                : ["off", "false", "0"].includes(signal?.state)
                  ? "off"
                  : "unknown",
            }
          : {}),
      };
      // A one-second visual target only. Never feed projected position into control.
      if (e.type === "gate" && reading.moving && !closed && reading.percent != null &&
          ["opening","closing"].includes(reading.state)) {
        const next = gates.get(e.id).estimate(now + 1000);
        if (next != null) row.visualTarget = Math.min(99, Math.max(1, next));
      }
      if (connected)
        ctrl.update(
          e,
          row,
          states,
          now,
          config,
          language,
          gates.get(e.id)?.learned.close,
          gates.get(e.id),
        );
      return row;
    });
    const result = view(),
      key = JSON.stringify(result);
    if (key !== last) {
      last = key;
      for (const send of subscriptions) send(result);
    }
  }
  reset();
  refresh();
  const disconnect = ha.connect({
    snapshot(list, zone, meta) {
      timeZone = zone;
      localSlot = zone ? weekClock(zone) : null;
      language = meta?.language ?? "en";
      ctrl.reset();
      states = new Map(list.map((s) => [s.entity_id, s]));
      connected = true;
      log("HA", "connected");
      reset();
      refresh();
    },
    event({ data: { entity_id: id, new_state: s } }) {
      if (
        !connected ||
        (s?.last_updated && states.get(id)?.last_updated >= s.last_updated)
      )
        return;
      if (
        /^sensor\.[a-z0-9_]+_(open|close)_request$/.test(id) &&
        states.get(id)?.state !== s?.state
      ) {
        const pair = id.replace(/_close_request$/, "_open_request");
        if (!config.entries.some((e) => e.control?.geo.some((g) => g.id === pair)))
          log("HA", "GeoTrigger.unassigned", {
            entity: id,
            state: s?.state ?? "missing",
          });
      }
      if (s) states.set(id, s);
      else states.delete(id);
      if (
        config.entries.some(
          (e) =>
            sources(e).includes(id) || e.control?.cycle === id ||
            e.control?.blocks.some((k) => k.id === id) ||
            e.control?.geo.some(
              (g) =>
                g.id === id ||
                g.id.replace(/_open_request$/, "_close_request") === id,
            ),
        )
      )
        refresh();
    },
    connection(ok) {
      if (!ok) {
        if (connected) log("HA", "disconnected");
        connected = false;
        states.clear();
        ctrl.reset();
        reset();
        refresh();
      }
    },
  });
  const timer = setInterval(() => {
    if (connected && config.entries.length) refresh();
  }, 200);
  timer.unref();
  return {
    logs: () => history.slice(),
    commandFailed({ id, blockedClose }) {
      if (blockedClose) {
        ctrl.blockedClose(id);
        return;
      }
      log(id, "manual.failed");
      ctrl.commandFailed(id);
      refresh();
    },
    manual({
      id,
      action,
      target,
      token,
      resume,
      reverse = false,
      cancel = false,
      stepAction,
    }) {
      if (!connected || !["open", "stop", "close", "step", "recover"].includes(action))
        throw Error("Offline");
      refresh();
      if (pauses.has(id)) throw Error("Entry paused");
      if ((resume || reverse) && !token) throw Error("Missing command token");
      if (resume) {
        const result = ctrl.resume(id, action, target, token);
        if (!result.waiting) log(id, "manual.resume", { action, target });
        refresh();
        return result;
      }
      const cmd = rows.find((r) => r.id === id)?.actions?.[action];
      // The same cyclic relay may now correspond to a different step.
      if (
        !cmd ||
        !!cmd.reverse !== reverse ||
        !!cmd.cancel !== cancel ||
        cmd.stepAction !== stepAction ||
        cmd.service_data.entity_id !== target
      ) {
        log(id, "manual.blocked", {
          action,
          reason: rows.find((r) => r.id === id)?.reasons?.[action] ?? "commandChanged",
        });
        throw Error("Blocked");
      }
      const reserved = ctrl.reserve(id, action, token);
      log(id, "manual.accepted", { action, target, reverse, cancel });
      refresh();
      return reserved;
    },
    preferences({ entry, changes, pause }) {
      const next = structuredClone(config);
      const item = next.entries.find((e) => e.id === entry);
      if (!item) throw Error("Unknown entry");
      if (pause !== undefined) {
        if (!connected || ![true,false,"today"].includes(pause) || changes !== undefined)
          throw Error("Invalid pause");
        const deadlines = new Map(pauses);
        if (pause) deadlines.set(entry, pause === "today" ? nextMidnight(Date.now(), timeZone) : Date.now() + 3600000);
        else deadlines.delete(entry);
        save(config, learned, deadlines);
        log(entry, pause ? "automation.paused" : "automation.resumed");
        refresh();
        return { pauseUntil: pauses.get(entry) ?? null };
      }
      const c = (item.control ??= defaults());
      const sources = new Set(c.geo.map((g) => g.id));
      for (const id of states.keys())
        if (/^sensor\.[a-z0-9_]+_open_request$/.test(id) &&
            states.has(id.replace(/_open_request$/, "_close_request")))
          sources.add(id);
      if (changes === undefined)
        return {
          revision, disabled: c.disabled, autocloseDisabled: c.autocloseDisabled, carControl:c.carControl !== false,
          duration: c.duration, geo: c.geo, sources: [...sources], cameras: item.cameras ?? [],
          systemDisabled: !!config.disabled,
        };
      if (changes.revision !== revision || !connected ||
          !Array.isArray(changes.geo) || changes.geo.some((g) => !sources.has(g.id)))
        throw Error("Invalid or stale preferences");
      const { disabled, autocloseDisabled, duration, geo } = changes;
      if (changes.cameras !== undefined) item.cameras = changes.cameras;
      if (changes.systemDisabled !== undefined) next.disabled = changes.systemDisabled;
      if (changes.carControl !== undefined) c.carControl = changes.carControl;
      Object.assign(c, { disabled, autocloseDisabled, duration, geo });
      this.configure({ ...next, revision });
      return {};
    },
    setting({ id, value }) {
      const item = view().settings.find((s) => s.id === id);
      if (!item || typeof item.value !== typeof value)
        throw Error("Unknown setting");
      const next = structuredClone(config);
      if (item.device === "auto_entry") next.disabled = value;
      else {
        const e = next.entries.find(
          (e) => "auto_entry_" + e.id === item.device,
        );
        const c = (e.control ??= defaults());
        if (item.kind === "car_control") c.carControl = value;
        else if (item.kind === "geo_disabled")
          c.geo.find(
            (g) => g.id === "sensor." + item.source + "_open_request",
          ).disabled = value;
        else
          c[
            item.kind === "autoclose_disabled" ? "autocloseDisabled" : item.kind
          ] = value;
      }
      this.configure(next);
    },
    configure(data) {
      if (data.revision !== undefined && data.revision !== revision)
        throw Error("Configuration changed");
      const next = validate(data);
      const times = {};
      for (const entry of next.entries) {
        if (entry.type !== "gate") continue;
        const key = signature(entry);
        const measured =
          data.measurements === undefined
            ? learned[key]
            : Object.hasOwn(data.measurements, entry.id)
              ? data.measurements[entry.id]
              : null;
        if (!measured) continue;
        const { open, close } = measured;
        if (
          ![open, close].every((s) => Number.isFinite(s) && s >= 1 && s <= 3600)
        )
          throw Error("Invalid measurements");
        times[key] = { open, close };
      }
      save(next, times);
      const before = new Map(gates);
      revision = randomUUID();
      config = next;
      log("AutoEntry", "configured", { entries: next.entries.map((e) => e.id) });
      ctrl.prune(config.entries);
      learned = times;
      reset();
      for (const [id, g] of gates)
        if (
          JSON.stringify(before.get(id)?.learned) ===
            JSON.stringify(g.learned) &&
          JSON.stringify({ ...before.get(id)?.e, cameras: undefined, control: null }) ===
            JSON.stringify({ ...g.e, cameras: undefined, control: null })
        ) {
          const previous = before.get(id);
          if (previous.e.control?.cycle !== g.e.control?.cycle)
            previous.nextDirection = null;
          previous.e = g.e;
          gates.set(id, previous);
        }
      refresh();
    },
    panel: () => ({
      revision,
      config,
      connected,
      statuses: rows.map((r) => ({ ...r, learned: gates.get(r.id)?.learned })),
      entities: [...states.keys()]
        .filter((k) => !k.startsWith("sensor.auto_entry_"))
        .sort(),
    }),
    widgetView: () => ({
      appVersion: "0.3.17",
      connected,
      widgetsAdminOnly: config.widgetsAdminOnly,
      statuses: rows,
    }),
    subscribeEntities(send) {
      subscriptions.add(send);
      send(view());
      return () => subscriptions.delete(send);
    },
    async loaded() {
      try {
        return (
          (await ha.call("auto_entry/status")).version === "0.3.16" &&
          subscriptions.size > 0
        );
      } catch {
        return false;
      }
    },
    stop() {
      ctrl.stop();
      clearInterval(timer);
      disconnect?.();
    },
  };
}
