import test from "node:test";
import assert from "node:assert/strict";

import { createSimulationEngine } from "../src/sim/engine.js";

test("an interval keeps a stable cancellable id after its first tick", () => {
  let ticks = 0;
  const engine = createSimulationEngine({ nowMs: 0 });
  const timerId = engine.scheduleInterval(() => {
    ticks += 1;
  }, 10);

  engine.advanceTime(10);
  engine.clearScheduled(timerId);
  engine.advanceTime(100);

  assert.equal(ticks, 1);
});

test("an interval can cancel itself from inside its callback", () => {
  let ticks = 0;
  const engine = createSimulationEngine({ nowMs: 0 });
  let timerId = 0;
  timerId = engine.scheduleInterval(() => {
    ticks += 1;
    engine.clearScheduled(timerId);
  }, 10);

  engine.advanceTime(100);

  assert.equal(ticks, 1);
});
