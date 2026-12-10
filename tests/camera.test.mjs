import assert from "node:assert/strict";
import test from "node:test";
import { frameBlend, stagePosition, stageProgress } from "../lib/camera.ts";

test("all scenes are reachable in both scroll directions and the last frame holds", () => {
  for (const scenes of [5, 6, 11]) {
    const positions = Array.from({ length: scenes }, (_, index) => stageProgress(index, scenes));
    const steps = positions.map((progress) => Math.round(stagePosition(progress, scenes)));
    const reversed = positions.toReversed().map((progress) => Math.round(stagePosition(progress, scenes)));
    assert.deepEqual(reversed, steps.toReversed());
    assert.equal(steps.length, scenes);
    assert.equal(new Set(steps).size, scenes);
    assert.equal(stagePosition(1, scenes), scenes - 1);
    assert.ok(stageProgress(scenes - 1, scenes) < 1);
  }
});

test("image blends are continuous at a scene boundary and disabled with reduced motion", () => {
  assert.equal(frameBlend(4.6, false), 0);
  assert.ok(frameBlend(4.8, false) > 0 && frameBlend(4.8, false) < 1);
  assert.ok(frameBlend(4.9999, false) > .999);
  assert.equal(frameBlend(5, false), 0);
  assert.equal(frameBlend(4.9999, true), 0);
});
