# Carnot Heat Engine — Model

See the [implementation notes](implementation-notes.md) for playhead timing and the independent work integral.

## Overview

One mole of ideal gas follows a reversible Carnot cycle. Each screen starts paused
and has its own parameters.

- **Intro** pairs a piston and reservoirs with a pressure–volume diagram. Step
  between stages and switch gas type. The expansion ratio stays at 2.
- **Efficiency Lab** compares heat and work with a previous cycle, an optional
  temperature–entropy diagram and an efficiency versus cold-temperature graph.
  Explore shows efficiency. Measure asks for a percentage from 0 to 100 and
  accepts an answer within 2 percentage points of the calculated value. The entry
  starts at 0, which is never correct.
- **Reversed Cycle** runs the path backwards. Switch between refrigerator
  (initially selected) and heat pump to change which heat transfer counts as useful.

## The four legs

Corner states are numbered in engine (clockwise on a PV diagram) order:

| Leg | Process | Reservoir | Heat | Work |
|---|---|---|---|---|
| 1 → 2 | isothermal expansion at T_hot | hot, in contact | Q_hot absorbed | done by the gas |
| 2 → 3 | adiabatic expansion, T_hot → T_cold | insulated | 0 | done by the gas |
| 3 → 4 | isothermal compression at T_cold | cold, in contact | Q_cold rejected | done on the gas |
| 4 → 1 | adiabatic compression, T_cold → T_hot | insulated | 0 | done on the gas |

Work W is positive when done by the gas. Heat Q is positive into the gas.
The cycle totals Q_hot and Q_cold below are both positive magnitudes. The model
uses R = 8.314 J/(mol·K).

- Ideal gas law: `PV = nRT`
- Isothermal leg: `W = nRT·ln(V_f/V_i)` and `ΔU = 0`, so `Q = W`
- Adiabatic leg: `PV^γ = const`, equivalently `TV^(γ−1) = const`, with `Q = 0` and
  `W = −ΔU = nC_v(T_i − T_f)`, where `C_v = R/(γ − 1)`

## Closing the cycle, and what the third slider actually controls

Given T_hot, T_cold and γ, the adiabatic relation fixes the volume ratio each
adiabatic leg must span:

```
τ = (T_hot / T_cold)^(1/(γ − 1))
```

One further number is needed to pin the cycle down. The simulation uses the
volume ratio across the hot isothermal leg, `r = V₂/V₁`, labelled **Expansion
Ratio V₂/V₁**. The other three corners follow:

```
V₁ = 10 L      V₂ = r·V₁      V₃ = τ·V₂      V₄ = τ·V₁
```

so `V₃/V₄ = r` as well — **both isothermal legs sweep the same volume ratio.**
That is the structural reason the efficiency simplifies, and it is worth pointing
out to students:

```
Q_hot  = nR·T_hot ·ln r
Q_cold = nR·T_cold·ln r
η = W/Q_hot = (Q_hot − Q_cold)/Q_hot = 1 − T_cold/T_hot
```

The ln r factor cancels. Neither how far the gas expands, nor how much gas there
is, nor which gas it is survives into η.

The overall span is rτ. At T_hot/T_cold = 4, τ alone is 8 for a monatomic gas
or 32 for a diatomic gas. Interpreting the expansion slider as the overall span
would therefore make some temperature settings impossible.

## Entropy and the T–S view

Entropy changes only on the isothermal legs, by +nR ln r during hot
expansion and −nR ln r during cold compression. Take ΔS = nR ln r as the positive width. Plotted against
temperature the cycle is therefore a **rectangle**: width ΔS, height
T_hot − T_cold. Its area, `ΔS·(T_hot − T_cold)`, is the net work — the same net
work the PV loop encloses.

The horizontal legs have equal length, so the ratio of heat magnitudes is the
ratio of the absolute temperatures.

## Running it backwards

The Reversed Cycle screen traverses the same four legs counter-clockwise. Nothing
about the corner points changes; `Q_hot`, `Q_cold` and `W` keep the same
magnitudes, and only the direction of every flow flips. Work now goes *in*, heat
is drawn *from* the cold reservoir and delivered *to* the hot one, and the figure
of merit becomes the coefficient of performance:

```
COP_cooling = Q_cold/W = T_cold/(T_hot − T_cold)
COP_heating = Q_hot /W = T_hot /(T_hot − T_cold) = COP_cooling + 1
```

The `+ 1` is the work itself, which ends up in the hot reservoir along with the
pumped heat. A COP above 1 is not a violation of anything — it is a ratio of heat
moved to work spent, not an efficiency.

## Quantities and units

| Quantity | Range | Default | Notes |
|---|---|---|---|
| T_hot | 400–800 K | 600 K | kept ≥ 50 K above T_cold |
| T_cold | 200–500 K | 300 K | kept ≥ 50 K below T_hot |
| Expansion ratio V₂/V₁ | 2–8 | 2 | adjustable on Efficiency Lab and Reversed Cycle |
| γ | 5/3 or 7/5 | 5/3 | gas selector on Intro only |
| n | 1 mol | 1 mol | fixed in the controls |
| V₁ | 10 L | — | sets the absolute scale only |

The two reservoir temperatures are held at least 50 K apart. Letting them meet
would give η → 0 correctly, but would also collapse the PV diagram into a
meaningless sliver and make the T–S rectangle's height zero.

## Simplifications and assumptions

The gas passes through equilibrium states with constant heat capacities. No friction,
leakage, finite-rate heat exchange or entropy production reduces the ideal efficiency.
Piston height varies logarithmically with volume so even a large volume span fits.

Each leg lasts two seconds at normal playback speed. The playhead advances uniformly
in ln V on each isotherm and in T on each adiabat. This makes work per unit animation
time constant within each leg. Playback speed gives no information about engine power.

## References

- The reversible Carnot cycle, ideal-gas law and first law of thermodynamics supply the
  equations above. `src/common/model/carnotCycleGeometry.ts` defines the entropy
  origin, corner construction and independent pressure integral.
- `src/CarnotHeatEngineConstants.ts` supplies the gas constant, gas presets and
  classroom control ranges.
