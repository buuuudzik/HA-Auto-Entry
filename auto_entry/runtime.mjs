import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { Gate, sources, validate, closedState, lockState } from "./model.mjs";
const signature = (e) =>
  JSON.stringify([e.id, e.contact, e.closedWhen, e.lamp]);
export function createRuntime({ ha, file }) {
  let config = { entries: [], language: "auto", widgetsAdminOnly: false },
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
    learned = saved.learned ?? {};
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  function save(next = config, times = learned) {
    writeFileSync(
      file + ".tmp",
      JSON.stringify({ config: next, learned: times }),
      { mode: 0o600 },
    );
    renameSync(file + ".tmp", file);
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
          value: value ?? "unavailable",
        });
      add("status", r.state);
      if (r.type === "gate") add("percent_closed", r.percent);
    }
    return { connected, entities };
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
      return { id: e.id, type: e.type, name: e.name, entities, ...reading };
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
    snapshot(list) {
      states = new Map(list.map((s) => [s.entity_id, s]));
      connected = true;
      reset();
      refresh();
    },
    event({ data: { entity_id: id, new_state: s } }) {
      if (
        !connected ||
        (s?.last_updated && states.get(id)?.last_updated >= s.last_updated)
      )
        return;
      if (s) states.set(id, s);
      else states.delete(id);
      if (config.entries.some((e) => sources(e).includes(id))) refresh();
    },
    connection(ok) {
      if (!ok) {
        connected = false;
        states.clear();
        reset();
        refresh();
      }
    },
  });
  const timer = setInterval(() => {
    if (connected && gates.size) refresh();
  }, 200);
  timer.unref();
  return {
    configure(data) {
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
      config = next;
      learned = times;
      reset();
      for (const [id, g] of gates)
        if (
          JSON.stringify(before.get(id)?.learned) ===
            JSON.stringify(g.learned) &&
          JSON.stringify(before.get(id)?.e) === JSON.stringify(g.e)
        )
          gates.set(id, before.get(id));
      refresh();
    },
    panel: () => ({
      config,
      connected,
      statuses: rows.map((r) => ({ ...r, learned: gates.get(r.id)?.learned })),
      entities: [...states.keys()]
        .filter((k) => !k.startsWith("sensor.auto_entry_"))
        .sort(),
    }),
    widgetView: () => ({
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
          (await ha.call("auto_entry/status")).version === "0.1.0" &&
          subscriptions.size > 0
        );
      } catch {
        return false;
      }
    },
    stop() {
      clearInterval(timer);
      disconnect?.();
    },
  };
}
