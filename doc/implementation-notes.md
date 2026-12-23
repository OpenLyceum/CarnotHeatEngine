# Carnot Heat Engine — Implementation Notes

See the [model](model.md) for the cycle equations and which parameters each screen exposes.

## Architecture

Intro, Efficiency Lab and Reversed Cycle each compose their own `CarnotCycleModel`
and `TimeModel`. The diagrams share the preference `showCornerLabelsProperty`
(initialized by `?showCornerLabels=true` by default). Intro omits the expansion
slider and exposes the gas choice. The other screens allow adjustment of the
isothermal ratio and keep the monatomic preset. Reversed Cycle sets refrigerator
direction regardless of the cooling or heating choice. `CopFraming` selects the
numerator for the readout, leaving the path unchanged.

## Key design decisions

`compressionRatioProperty` is V₂/V₁. The derived overall span is
`volumeSpanRatio`. Applying the slider limits to this span would break closure
for large reservoir temperature ratios.

### Geometry and state

`carnotCycleGeometry.ts` separates the numerical functions from observable state. `CarnotCycleModel` wraps it in
Properties.

The split that matters for performance is **per-change vs. per-frame**:

- `geometryProperty` derives the four corner states and every per-cycle energy
  total. It recomputes only when an input Property changes, and it runs the
  numerical ∮P dV integration, so it is far too expensive for a frame loop.
- `stateProperty` interpolates along the current leg's analytic curve from
  `cycleStageProperty` + `stageProgressProperty`. That is the only thing that
  moves every frame, and it is a handful of arithmetic operations.

### Playhead parametrization

`cycleStageProperty` names a leg **geometrically** — the pair of corners it joins
— never the process taking place on it. `stageProgressProperty` runs 0 → 1 from
the leg's engine-order start corner to its end corner.

Running as a refrigerator does not change any of that: progress simply decreases
and the stage order reverses. Progress lives in `[0, 1)` running forwards and
`(0, 1]` running backwards, because adjacent legs share a corner and each has to belong to exactly one leg or the playhead stalls at a
corner. `CarnotCycleModel.step` handles both signs of time within each direction's
bounds. The stage stepper goes directly to the appropriate starting corner.
The time buttons in `createScreenChrome.ts` instead pass signed increments of
1/60 s through the screen model. Continuous playback uses 0.25×, 1× or 2×.

The process actually happening — expansion vs. compression — comes from
`processFor(stage, direction)`, and the view turns that into a localized label
through `src/common/view/stageStrings.ts`.

### The standing η cross-check

η is computed two ways: the closed form `1 − T_cold/T_hot`, and by numerically
integrating ∮P dV around the four analytic legs. `efficiencyAgreesProperty`
compares the finite results with an absolute tolerance of 10⁻⁶ over the allowed
efficiencies. The assertion runs when assertions are enabled. Composite Simpson
integration uses 200 intervals per leg and integrates the hot isotherm again for
the denominator. A wrong
corner-point derivation would otherwise produce a wrong number that still looks
entirely plausible.

The quadrature integrates in **log-volume space** (`u = ln V`, so `∫P dV = ∫P·V du`).
P·V is constant on an isothermal leg — making Simpson's rule exact there — and a
smooth exponential in u on an adiabatic one. Integrating in V directly loses several
digits on the wide adiabats at the top of the parameter ranges, which would
undercut the whole point of having an independent check.

## The view

### Diagram scales

`CycleDiagramNode` owns the chart transform, grid, ticks and labels. The
PV and T–S subclasses call `setRanges` to update the axes and `niceStep`
determines tick spacing. Across the full model ranges the volume ratio can
reach 8 × 32 = 256 and pressure ratio 4 × 256 = 1,024. A fixed range would
compress smaller cycles. The UI separates the gas and ratio controls, so the
two maxima are model bounds.

### Layout notes

- The PV diagram is anchored by its **right** edge against the control panel.
  Its corner labels overhang the plot frame (they sit in an unclipped
  `overlayLayer`), so centring it in the available gap let them collide with the
  panel.
- `CarnotCycleNode` pins its own `localBounds` to the widest reservoir
  arrangement. Without that, a reservoir sliding in or out would change the
  node's bounds and drag the whole cylinder sideways under a `left`-anchored
  layout.
- Piston height maps to volume **logarithmically**. A linear map would pin the
  piston to the cylinder base for three of the four corners at high volume spans.
  The smallest drawn gas height (`MIN_GAS_HEIGHT`) keeps the heat arrow inside the gas.
- PV corner labels are pushed away from the two legs meeting at each corner. The
  loop is too curved to push them away from its centroid.
- The Measure-mode self-check is its own panel (`MeasurePanelNode`) rather than a
  section inside `EfficiencyPanelNode`, so switching modes does not change the
  energy panel's height and shove the rest of the screen around. Its verdict
  `accessibleParagraph` stays `null` until a verdict exists (avoiding empty-PDOM
  assertions under `?ea`).
- `pdomOrder` is applied on wrapper `Node`s rather than directly on `ScreenView`.

### Ghosted previous cycle

`EfficiencyLabModel` captures the previous geometry from the `DerivedProperty`
listener's old value, but holds it until the parameters have been still for
`GHOST_SETTLE_TIME_S`. Publishing it immediately would make the ghost trail a
slider drag by one frame, comparing nothing useful; settling it means the ghost
snaps to wherever the drag started.

The settle delay is 0.4 s of unscaled frame time, including while paused. Clear
the pending and displayed ghost after resetting cycle parameters because reset
itself triggers the capture listener.

### Parameter changes

A temperature crossing the 50 K minimum gap pushes the other temperature.
Changing γ leaves corners 1 and 2 fixed but moves 3 and 4. The model snaps
to the current leg's start in the active direction. `sanitizeParameters`
guards the pure calculation against invalid inputs independently of UI limits.

## Accessibility

`EfficiencyLabScreenSummaryContent` uses `isEfficiencyVisibleProperty` just
like the efficiency panel and limit inset. A hidden answer must stay hidden
in speech. Checking reveals the result. Editing the answer or changing the
cycle withdraws it.

Each stage-stepper press announces the process and the gas's P, V and T, using the
sentence the Intro summary shows (`cycleStateDescription.ts`). The response belongs
to the press, not to the stage Property, so continuous playback stays silent. At the
minimum temperature gap the reservoir sliders also announce where the other
reservoir sits.

## Testing

| Path | Covers |
|---|---|
| `tests/carnotCycleGeometry.test.ts` | corner points against hand-computed values, both isothermal legs sweeping the same ratio, ∮P dV vs. the closed form across the parameter space, finiteness at every range extreme, leg parametrization |
| `tests/CarnotCycleModel.test.ts` | the temperature clamp, the stage stepper (never skips, wraps correctly, previous inverts next, in both directions), continuous stepping including huge dt, direction-aware process naming, COP, γ-change snapping, reset |
| `tests/EfficiencyLabModel.test.ts` | editing a checked answer hides the verdict, while stepping alone keeps it; the untouched answer is never accepted; ghost settling, clearing and reset during the delay; Reset All |
| `tests/ReversedCycleModel.test.ts` | refrigerator direction, and the COP and useful heat for each framing |
| `tests/view.test.ts` | stage stepper responses, step-button names, minimum-gap responses, checkbox contrast and corner-label directions |

In Measure mode verify by hand that neither the inset nor the screen summary
reveals the efficiency before Check.
