---
id: T52
title: Simulation framework - Previous and focal label
type: independent
depends_on: []
status: in_review
review: human
---

Extend the shared Simulation framework so a learner can pause, step back and read each step without the stage.

## Scope

`src/components/simulation/`, `src/components/Icon.tsx`, the `useStageCamera` calls in Lessons 1 and 2, `PLAN.md` and `docs/lesson-authoring.md`. No other Simulation changes.

## Covers

- **Previous** beside Step: pauses and jumps to the end of the previous step, with no reverse movement. Disabled at Ready. Reset keeps scenario choices; changing a scenario returns to Ready. Speeds stay 0.5×, 1× and 2×.
- **Focal label** (`focus`): a heading and three cells per step, sized to the tallest step so nothing moves. With it, `panel` moves into a collapsed details row under the controls.
- **Narrow screens**: below 600px a frame with `focus` keeps the focal label, caption and controls together; the stage becomes an optional full map that scrolls sideways.
- `chapter`, `meter` and `summary` props for the step label, a running total and a result row.
- The stage camera animates a transform on the stage content, not the `viewBox`, and jumps when the step has no movement time (Previous, Reset, reduced motion).

## Done when

- Frames stay at the 960px Simulation width; icons come from `Icon`.
- Lessons 3-6 play, step and reset as before.
- `PLAN.md` and `docs/lesson-authoring.md` describe the new controls and rules.
- Type check, lint and build pass.
