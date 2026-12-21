import test from "node:test";
import assert from "node:assert/strict";
import { translate } from "./web/locale.js";

globalThis.HTMLElement = class {};
globalThis.customElements = { define() {} };
const { card, icon } = await import("./web/widget.js");
const render = (row) => card({ duration: 60, ...row }, translate("pl"));

test("door leaf displays only confirmed lock states on closed doors", () => {
  for (const lock of ["locked", "unlocked", "open"]) {
    const row = { type: "door", closed: true, lock };
    assert.ok(
      render(row).includes(
        'data-lock="' + (lock === "locked" ? lock : "unlocked") + '"',
      ),
    );
    const opened = render({ ...row, closed: false, state: "opened" });
    assert.ok(
      !opened.includes("data-lock") &&
        !opened.includes(icon("lock")) &&
        !opened.includes(icon("unlock")),
    );
  }
  assert.doesNotMatch(
    render({ type: "door", closed: true, lock: "unknown" }),
    /data-lock/,
  );
});

test("beacon follows lamp independently of gate movement", () => {
  const gate = { type: "gate", moving: true };
  assert.doesNotMatch(render(gate), /Lampka ruchu/);
  assert.match(render({ ...gate, lamp: "off" }), /Lampka ruchu · Wył/);
  assert.match(
    render({ ...gate, moving: false, lamp: "lit" }),
    /Lampka ruchu · Wł/,
  );
  assert.match(render({ ...gate, lamp: "unknown" }), /Lampka ruchu · [^?]+/);
});

test("motion and timer explanation appear on the affected card only", () => {
  const detection = { motion: true, phase: "level", timer: "paused" };
  const row = { type: "wicket", autoBlocked: true };
  assert.match(render({ ...row, detection }), /Wykryto ruch/);
  assert.match(render({ ...row, detection }), /do ustania ruchu/);
  assert.doesNotMatch(render(row), /Wykryto ruch/);
  assert.match(
    render({
      ...row,
      detection: { ...detection, phase: "pulse", timer: "reset" },
    }),
    /zresetowane/,
  );
});
