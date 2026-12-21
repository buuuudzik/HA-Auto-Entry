// Device and aggregate request pairs carry car events. Tracker pairs retain level controls.
export const vehicleSource = id => /^sensor\.(?:car_.+_place_|place_).+_open_request$/.test(id);
export function journeyDefaults(gate) {
  return {
    D: gate ? "open" : "none",
    departure: "close",
    arrival: gate ? "open" : "none",
    parkHome: gate ? "close" : "open",
    parkOutside: gate ? "close" : "none",
    P: gate ? "close" : "none",
    passed: gate ? "close" : "none",
    delay: gate ? 15 : 0,
  };
}

export function checkedJourney(rules, gate) {
  if (!rules || typeof rules !== "object" || Array.isArray(rules)) throw Error("Invalid car rules");
  const values = journeyDefaults(gate);
  for (const [key, value] of Object.entries(rules)) {
    if (!Object.hasOwn(values, key) || (key === "delay"
        ? !Number.isInteger(value) || value < 0 || value > 300
        : !["none", "open", "close"].includes(value)))
      throw Error("Invalid car event");
    values[key] = value;
  }
  return values;
}

// Use the same editor in the add-on and in the dashboard shadow root.
export function setupJourneys(form, pairs, gate, t) {
  for (const el of form.querySelectorAll("[data-geo], [data-source]")) {
    const id = el.dataset.geo || el.dataset.source;
    if (!vehicleSource(id)) continue;
    el.querySelector('option[value="both"]').textContent = t("byEvent");
    const existing = pairs.find(pair => pair.id === id);
    const rules = existing?.rules || journeyDefaults(gate);
    const section = document.createElement("details");
    section.className = "journey";
    const heading = document.createElement("summary");
    heading.textContent = t("journey");
    section.append(heading);
    const fields = {};
    for (const [key, value] of Object.entries(rules)) {
      const label = document.createElement("label");
      label.textContent = t("trip_" + key);
      const input = document.createElement(key === "delay" ? "input" : "select");
      if (key === "delay") {
        Object.assign(input, { type:"number", min:"0", max:"300", step:"1", required:true });
      } else {
        for (const [mode, title] of [["none","ignore"],["open",gate?"open":"unlock"],["close",gate?"close":"bolt"]])
          input.add(new Option(t(title), mode));
      }
      input.value = value;
      fields[key] = input;
      label.append(input);
      section.append(label);
    }
    const help = document.createElement("small");
    help.textContent = t("tripHelp");
    section.append(help);
    el.closest("label").after(section);
    const sync = () => {
      section.hidden = ["off","none"].includes(el.value);
      fields.delay.disabled = section.hidden;
      for (const input of section.querySelectorAll("select")) {
        input.options[1].disabled = el.value === "close";
        if (input.value === "open" && el.value === "close") {
          input.dataset.restore = "open";
          input.value = "none";
        } else if (el.value !== "close" && input.dataset.restore) {
          input.value = input.dataset.restore;
          delete input.dataset.restore;
        }
      }
    };
    section.addEventListener("change", event => { delete event.target.dataset.restore; });
    fields.delay.oninvalid = () => { section.open = true; };
    el.onchange = sync;
    sync();
    el.readJourney = () => Object.fromEntries(Object.entries(fields)
      .map(([k, input]) => [k, k === "delay" ? input.valueAsNumber : (input.dataset.restore || input.value)]));
  }
}

export function readSource(el) {
  const pair = { id: el.dataset.geo || el.dataset.source, disabled: el.value === "close" };
  if (el.readJourney) pair.rules = el.readJourney();
  return pair;
}
