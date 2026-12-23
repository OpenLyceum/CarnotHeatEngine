/**
 * View-level regression tests: what the stage stepper, step buttons and reservoir
 * sliders tell a screen-reader user, the contrast of the Efficiency Lab checkboxes,
 * and where diagram labels point.
 */

import { Vector2 } from "scenerystack/dot";
import { Color, Node } from "scenerystack/scenery";
import { Checkbox, Slider } from "scenerystack/sun";
import { Utterance } from "scenerystack/utterance-queue";
import { describe, expect, it, vi } from "vitest";
import CarnotHeatEngineColors from "../src/CarnotHeatEngineColors.js";
import { CarnotCycleModel } from "../src/common/model/CarnotCycleModel.js";
import { CycleDirection } from "../src/common/model/CycleDirection.js";
import { CycleParameterControls } from "../src/common/view/CycleParameterControls.js";
import { outwardCornerDirection } from "../src/common/view/chartUtils.js";
import { createTimeControlNode } from "../src/common/view/createScreenChrome.js";
import { StageStepperNode } from "../src/common/view/StageStepperNode.js";
import { EfficiencyLabModel } from "../src/efficiency-lab/model/EfficiencyLabModel.js";
import { EfficiencyLabControlPanel } from "../src/efficiency-lab/view/EfficiencyLabControlPanel.js";
import { StringManager } from "../src/i18n/StringManager.js";
import { IntroModel } from "../src/intro/model/IntroModel.js";

const strings = StringManager.getInstance();

/** Every descendant of `root` (inclusive) that satisfies `predicate`. */
const descendants = <T extends Node>(root: Node, predicate: (node: Node) => node is T): T[] => [
  ...(predicate(root) ? [root] : []),
  ...root.children.flatMap((child) => descendants(child, predicate)),
];

describe("StageStepperNode responses", () => {
  it("announces the process and P, V, T on each press", () => {
    const cycle = new CarnotCycleModel();
    const stepper = new StageStepperNode(cycle, strings.getIntroA11yStrings().controls);
    const nextButton = stepper.controlsInOrder[2];
    expect(nextButton).toBeDefined();
    if (nextButton) {
      const respond = vi.spyOn(nextButton, "addAccessibleResponse").mockImplementation(() => undefined);
      nextButton.pdomClick();
      expect(respond).toHaveBeenCalledTimes(1);
      expect(Utterance.alertableToText(respond.mock.calls[0]?.[0] ?? null)).toBe(
        "Adiabatic Expansion. Pressure 249 kilopascals, volume 20 liters, temperature 600 kelvin.",
      );
      // Playback carries the playhead over a corner without announcing it.
      cycle.step(3);
      expect(respond).toHaveBeenCalledTimes(1);
    }
  });

  it("names the reversed process on the Reversed Cycle screen", () => {
    const cycle = new CarnotCycleModel(CycleDirection.REFRIGERATOR);
    const stepper = new StageStepperNode(cycle, strings.getReversedCycleA11yStrings().controls);
    const firstButton = stepper.controlsInOrder[0];
    if (firstButton) {
      const respond = vi.spyOn(firstButton, "addAccessibleResponse").mockImplementation(() => undefined);
      firstButton.pdomClick();
      expect(Utterance.alertableToText(respond.mock.calls[0]?.[0] ?? null)).toMatch(
        /^Isothermal Compression \(Hot\)\./,
      );
    }
    expect(firstButton).toBeDefined();
  });
});

describe("playback buttons", () => {
  it("gives the two step buttons different accessible names", () => {
    const timeControl = createTimeControlNode(new IntroModel());
    const names = descendants(timeControl, (node): node is Node => node instanceof Node).map(
      (node) => node.accessibleName,
    );
    expect(names).toContain("Step backward");
    expect(names).toContain("Step forward");
  });
});

describe("reservoir sliders at the minimum gap", () => {
  it("say where the other reservoir is, and nothing when there is room", () => {
    const cycle = new CarnotCycleModel();
    const controls = new CycleParameterControls(cycle, strings.getIntroA11yStrings().controls);
    const sliders = descendants(controls, (node): node is Slider => node instanceof Slider);
    // The response reads the model, not the values it is handed.
    const responseOf = (index: number) => sliders[index]?.pdomCreateContextResponseAlert?.(0, 0, 0);
    expect(sliders.length).toBe(3);
    expect(responseOf(0)).toBeNull();
    expect(responseOf(1)).toBeNull();

    cycle.tColdProperty.value = 500;
    cycle.tHotProperty.value = 500;
    expect(responseOf(0)).toBe("Cold reservoir is at 450 kelvin, the minimum 50 kelvin below the hot reservoir.");
    expect(responseOf(1)).toBe("Hot reservoir is at 500 kelvin, the minimum 50 kelvin above the cold reservoir.");
  });
});

describe("Efficiency Lab checkboxes", () => {
  it("draw the glyph on the light control surface, not the panel fill", () => {
    const panel = new EfficiencyLabControlPanel(new EfficiencyLabModel());
    const checkboxes = descendants(panel, (node): node is Checkbox => node instanceof Checkbox);
    expect(checkboxes.length).toBe(3);
    for (const checkbox of checkboxes) {
      expect(checkbox.checkboxColorBackground).toBe(CarnotHeatEngineColors.controlSurfaceColorProperty);
    }
    const glyph = Color.toColor(CarnotHeatEngineColors.controlSurfaceTextColorProperty);
    const box = Color.toColor(CarnotHeatEngineColors.controlSurfaceColorProperty);
    expect(Color.getLuminance(box) - Color.getLuminance(glyph)).toBeGreaterThan(200);
  });
});

describe("outwardCornerDirection", () => {
  it("bisects the outer angle", () => {
    const outward = outwardCornerDirection(new Vector2(0, 0), new Vector2(-5, 0), new Vector2(0, 2));
    expect(outward.x).toBeCloseTo(Math.SQRT1_2, 10);
    expect(outward.y).toBeCloseTo(-Math.SQRT1_2, 10);
  });

  it("falls back to up when there is no preferred side", () => {
    expect(outwardCornerDirection(new Vector2(0, 0), new Vector2(-1, 0), new Vector2(1, 0)).y).toBe(-1);
    expect(outwardCornerDirection(new Vector2(0, 0), new Vector2(0, 0), new Vector2(1, 0)).y).toBe(-1);
  });
});
