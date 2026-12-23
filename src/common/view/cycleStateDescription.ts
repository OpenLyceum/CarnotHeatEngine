/**
 * cycleStateDescription.ts
 *
 * The spoken description of where the playhead is: the process under way plus
 * the gas's pressure, volume and temperature. The Intro screen summary and the
 * stage stepper's responses share it, so a screen-reader user hears the same
 * wording from both.
 */

import { DerivedProperty, PatternStringProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { StringManager } from "../../i18n/StringManager.js";
import type { CarnotCycleModel } from "../model/CarnotCycleModel.js";
import { formatSignificant } from "./chartUtils.js";
import { createStageLabelProperty } from "./stageStrings.js";

/** A live "<process>. Pressure …, volume …, temperature …" sentence for `cycle`. */
export const createCycleStateDescriptionProperty = (cycle: CarnotCycleModel): TReadOnlyProperty<string> =>
  new PatternStringProperty(StringManager.getInstance().getIntroA11yStrings().currentDetailsStringProperty, {
    stage: createStageLabelProperty(cycle.processProperty),
    pressure: new DerivedProperty([cycle.pressureProperty], (pressure) => formatSignificant(pressure / 1000)),
    volume: new DerivedProperty([cycle.volumeProperty], (volume) => formatSignificant(volume * 1000)),
    temperature: new DerivedProperty([cycle.temperatureProperty], (temperature) => formatSignificant(temperature, 4)),
  });
