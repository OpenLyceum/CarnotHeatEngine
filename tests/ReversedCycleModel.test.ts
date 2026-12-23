/**
 * Unit tests for {@link ReversedCycleModel}: the cooling / heating framing picks
 * the COP and the useful heat without touching the cycle itself.
 */

import { describe, expect, it } from "vitest";
import { CycleDirection } from "../src/common/model/CycleDirection.js";
import { CopFraming } from "../src/reversed-cycle/model/CopFraming.js";
import { ReversedCycleModel } from "../src/reversed-cycle/model/ReversedCycleModel.js";

describe("ReversedCycleModel framing", () => {
  it("starts as a refrigerator with COP T_c/(T_h − T_c) and Q_cold as the useful heat", () => {
    const model = new ReversedCycleModel();
    model.cycle.tColdProperty.value = 450; // T_hot stays at 600 K
    expect(model.cycle.directionProperty.value).toBe(CycleDirection.REFRIGERATOR);
    expect(model.copProperty.value).toBeCloseTo(3, 10);
    expect(model.usefulHeatProperty.value).toBe(model.cycle.qColdProperty.value);
    expect(model.usefulHeatProperty.value / model.cycle.workProperty.value).toBeCloseTo(3, 8);
    model.dispose();
  });

  it("switches to COP T_h/(T_h − T_c) and Q_hot as a heat pump, leaving the cycle alone", () => {
    const model = new ReversedCycleModel();
    model.cycle.tColdProperty.value = 450;
    const geometry = model.cycle.geometryProperty.value;
    model.framingProperty.value = CopFraming.HEATING;
    expect(model.copProperty.value).toBeCloseTo(4, 10);
    expect(model.usefulHeatProperty.value).toBe(model.cycle.qHotProperty.value);
    expect(model.usefulHeatProperty.value / model.cycle.workProperty.value).toBeCloseTo(4, 8);
    expect(model.cycle.geometryProperty.value).toBe(geometry);
    model.dispose();
  });

  it("resets the framing but keeps the screen's own direction", () => {
    const model = new ReversedCycleModel();
    model.framingProperty.value = CopFraming.HEATING;
    model.reset();
    expect(model.framingProperty.value).toBe(CopFraming.COOLING);
    expect(model.cycle.directionProperty.value).toBe(CycleDirection.REFRIGERATOR);
    model.dispose();
  });
});
