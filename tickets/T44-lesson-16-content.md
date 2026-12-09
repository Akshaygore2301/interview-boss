---
id: T44
title: L16 Scaling - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `scaling` following `docs/lesson-authoring.md`.

## Covers

- Why scale: more users than one machine can serve
- Vertical vs horizontal scaling
- Load balancers and algorithms (round robin, least connections)
- Stateless servers and where state goes
- Health checks, auto-scaling

## Analogy

Suggested: One faster cashier vs opening more checkout lanes. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/scaling.mdx` and `src/analogies/scaling/`. Embed the Simulation from `@/simulations/scaling` (T45 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
