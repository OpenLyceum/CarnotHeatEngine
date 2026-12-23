/**
 * Unit tests for {@link EfficiencyLabModel}: a Measure-mode verdict only ever
 * describes the answer that was actually checked, the untouched answer is never
 * accepted, and the ghosted previous cycle settles, clears and resets.
 */

import { describe, expect, it } from "vitest";
import {
  GHOST_SETTLE_TIME_S,
  MIN_TEMPERATURE_GAP,
  T_COLD_RANGE,
  T_HOT_RANGE,
} from "../src/CarnotHeatEngineConstants.js";
import { EfficiencyLabModel } from "../src/efficiency-lab/model/EfficiencyLabModel.js";
import { LabMode } from "../src/efficiency-lab/model/LabMode.js";

describe("EfficiencyLabModel Measure verdict", () => {
  it("withdraws a checked verdict when the answer is edited", () => {
    const model = new EfficiencyLabModel();
    model.modeProperty.value = LabMode.MEASURE;
    model.revealEfficiency();
    expect(model.isEfficiencyRevealedProperty.value).toBe(true);

    model.enteredEfficiencyPercentProperty.value += 1;
    expect(model.isEfficiencyRevealedProperty.value).toBe(false);
    expect(model.isEfficiencyVisibleProperty.value).toBe(false);
    model.dispose();
  });

  it("keeps the verdict when nothing changes after Check", () => {
    const model = new EfficiencyLabModel();
    model.modeProperty.value = LabMode.MEASURE;
    model.revealEfficiency();
    model.step(1 / 60);
    expect(model.isEfficiencyRevealedProperty.value).toBe(true);
    model.dispose();
  });
});

describe("EfficiencyLabModel untouched answer", () => {
  it("is not accepted for the default cycle", () => {
    const model = new EfficiencyLabModel();
    expect(model.isAnswerCorrectProperty.value).toBe(false);
    model.enteredEfficiencyPercentProperty.value = 50;
    expect(model.isAnswerCorrectProperty.value).toBe(true);
    model.dispose();
  });

  it("is not accepted at any allowed pair of temperatures", () => {
    const model = new EfficiencyLabModel();
    for (let tHot = T_HOT_RANGE.min; tHot <= T_HOT_RANGE.max; tHot += 10) {
      model.cycle.tHotProperty.value = tHot;
      // The warmest allowed cold reservoir gives the smallest efficiency.
      model.cycle.tColdProperty.value = Math.min(T_COLD_RANGE.max, tHot - MIN_TEMPERATURE_GAP);
      expect(model.isAnswerCorrectProperty.value).toBe(false);
    }
    model.dispose();
  });
});

describe("EfficiencyLabModel ghosted previous cycle", () => {
  it("shows the cycle from before a run of changes once the parameters settle", () => {
    const model = new EfficiencyLabModel();
    const original = model.cycle.geometryProperty.value;
    model.cycle.tHotProperty.value = 650;
    model.step(GHOST_SETTLE_TIME_S * 0.75);
    model.cycle.tHotProperty.value = 700; // restarts the delay
    model.step(GHOST_SETTLE_TIME_S * 0.75);
    expect(model.ghostGeometryProperty.value).toBeNull();
    model.step(GHOST_SETTLE_TIME_S * 0.5);
    expect(model.ghostGeometryProperty.value).toBe(original);
    model.dispose();
  });

  it("clearGhost discards both the shown and the pending ghost", () => {
    const model = new EfficiencyLabModel();
    model.cycle.tHotProperty.value = 700;
    model.step(GHOST_SETTLE_TIME_S);
    model.cycle.tHotProperty.value = 750;
    model.clearGhost();
    model.step(GHOST_SETTLE_TIME_S * 2);
    expect(model.ghostGeometryProperty.value).toBeNull();
    model.dispose();
  });

  it("leaves no ghost when reset during the settle delay", () => {
    const model = new EfficiencyLabModel();
    model.cycle.tHotProperty.value = 700;
    model.step(GHOST_SETTLE_TIME_S / 2);
    model.reset();
    model.step(GHOST_SETTLE_TIME_S * 2);
    expect(model.ghostGeometryProperty.value).toBeNull();
    model.dispose();
  });
});

describe("EfficiencyLabModel reset", () => {
  it("restores the mode, the answer, the verdict and the panels", () => {
    const model = new EfficiencyLabModel();
    model.modeProperty.value = LabMode.MEASURE;
    model.showGhostProperty.value = false;
    model.showEntropyDiagramProperty.value = true;
    model.showCarnotLimitProperty.value = true;
    model.cycle.tColdProperty.value = 400;
    model.enteredEfficiencyPercentProperty.value = 33;
    model.revealEfficiency();

    model.reset();
    expect(model.modeProperty.value).toBe(LabMode.EXPLORE);
    expect(model.showGhostProperty.value).toBe(true);
    expect(model.showEntropyDiagramProperty.value).toBe(false);
    expect(model.showCarnotLimitProperty.value).toBe(false);
    expect(model.cycle.tColdProperty.value).toBe(model.cycle.tColdProperty.initialValue);
    expect(model.enteredEfficiencyPercentProperty.value).toBe(0);
    expect(model.isEfficiencyRevealedProperty.value).toBe(false);
    model.dispose();
  });
});
