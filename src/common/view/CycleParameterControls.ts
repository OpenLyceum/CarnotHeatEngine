/**
 * CycleParameterControls.ts
 *
 * The three sliders that define the cycle — T_hot, T_cold, and the free volume
 * ratio — shared by all three screens so the same physics is driven the same way
 * everywhere. The Intro screen omits the ratio slider (it has the gas selector
 * and the stage stepper competing for space, and the ratio is the Efficiency
 * Lab's variable); the other two show all three.
 *
 * T_hot and T_cold are clamped against each other in the model, not here: drag
 * either one into the other and the model pushes it back, so the sliders can be
 * plain NumberControls.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { combineOptions } from "scenerystack/phet-core";
import { StringUtils } from "scenerystack/phetcommon";
import { type Node, type NodeOptions, VBox, type VBoxOptions } from "scenerystack/scenery";
import {
  COMPRESSION_RATIO_RANGE,
  MIN_TEMPERATURE_GAP,
  T_COLD_RANGE,
  T_HOT_RANGE,
} from "../../CarnotHeatEngineConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { CarnotCycleModel } from "../model/CarnotCycleModel.js";
import { createNumberControl } from "./createNumberControl.js";

/**
 * The accessible names and help text the three sliders need. Every screen's
 * `a11y.<screen>.controls` group satisfies at least the required subset.
 */
export type CycleParameterA11yStrings = {
  readonly hotTemperatureStringProperty: TReadOnlyProperty<string>;
  readonly hotTemperatureHelpStringProperty?: TReadOnlyProperty<string>;
  readonly coldTemperatureStringProperty: TReadOnlyProperty<string>;
  readonly coldTemperatureHelpStringProperty?: TReadOnlyProperty<string>;
  readonly expansionRatioStringProperty: TReadOnlyProperty<string>;
  readonly expansionRatioHelpStringProperty?: TReadOnlyProperty<string>;
};

type CycleParameterControlsSelfOptions = {
  /** Whether to include the expansion-ratio slider (off on the Intro screen). */
  includeExpansionRatio?: boolean;
  /** Extra Node options. */
  nodeOptions?: NodeOptions;
};

export type CycleParameterControlsOptions = CycleParameterControlsSelfOptions;

export class CycleParameterControls extends VBox {
  /** The sliders in tab order, for the ScreenView's pdomOrder. */
  public readonly controlsInOrder: Node[];

  public constructor(
    cycle: CarnotCycleModel,
    a11y: CycleParameterA11yStrings,
    providedOptions?: CycleParameterControlsOptions,
  ) {
    const options = combineOptions<CycleParameterControlsOptions>({ includeExpansionRatio: true }, providedOptions);

    const strings = StringManager.getInstance();
    const controlStrings = strings.getControlStrings();
    const units = strings.getUnitStrings();

    const commonA11y = strings.getCommonA11yStrings();

    // At the minimum gap, moving one reservoir pushes the other. Say where the
    // other one is, since nothing else tells a screen-reader user it moved.
    const createGapResponse =
      (otherTemperatureProperty: TReadOnlyProperty<number>, patternProperty: TReadOnlyProperty<string>) =>
      (): string | null =>
        cycle.tHotProperty.value - cycle.tColdProperty.value > MIN_TEMPERATURE_GAP
          ? null
          : StringUtils.fillIn(patternProperty.value, {
              temperature: toFixed(otherTemperatureProperty.value, 0),
              gap: MIN_TEMPERATURE_GAP,
            });

    const hotControl = createNumberControl(
      controlStrings.hotTemperatureStringProperty,
      cycle.tHotProperty,
      T_HOT_RANGE,
      {
        unitsProperty: units.kelvinStringProperty,
        delta: 10,
        accessibleName: a11y.hotTemperatureStringProperty,
        numberControlOptions: {
          sliderOptions: {
            pdomCreateContextResponseAlert: createGapResponse(
              cycle.tColdProperty,
              commonA11y.coldAtMinimumGapStringProperty,
            ),
          },
        },
        ...(a11y.hotTemperatureHelpStringProperty ? { accessibleHelpText: a11y.hotTemperatureHelpStringProperty } : {}),
      },
    );
    const coldControl = createNumberControl(
      controlStrings.coldTemperatureStringProperty,
      cycle.tColdProperty,
      T_COLD_RANGE,
      {
        unitsProperty: units.kelvinStringProperty,
        delta: 10,
        accessibleName: a11y.coldTemperatureStringProperty,
        numberControlOptions: {
          sliderOptions: {
            pdomCreateContextResponseAlert: createGapResponse(
              cycle.tHotProperty,
              commonA11y.hotAtMinimumGapStringProperty,
            ),
          },
        },
        ...(a11y.coldTemperatureHelpStringProperty
          ? { accessibleHelpText: a11y.coldTemperatureHelpStringProperty }
          : {}),
      },
    );

    const controls: Node[] = [hotControl, coldControl];
    if (options.includeExpansionRatio !== false) {
      controls.push(
        createNumberControl(
          controlStrings.expansionRatioStringProperty,
          cycle.compressionRatioProperty,
          COMPRESSION_RATIO_RANGE,
          {
            decimalPlaces: 1,
            delta: 0.1,
            accessibleName: a11y.expansionRatioStringProperty,
            ...(a11y.expansionRatioHelpStringProperty
              ? { accessibleHelpText: a11y.expansionRatioHelpStringProperty }
              : {}),
          },
        ),
      );
    }

    super(
      combineOptions<VBoxOptions>(
        {
          children: controls,
          align: "center",
          spacing: 6,
        },
        options.nodeOptions,
      ),
    );

    this.controlsInOrder = controls;
  }
}
