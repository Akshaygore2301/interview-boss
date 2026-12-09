---
id: T40
title: L14 Logging and monitoring - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `logging-and-monitoring` following `docs/lesson-authoring.md`.

## Covers

- Why: you cannot fix what you cannot see
- Logs, metrics, traces
- Structured logs, log levels, request ids
- Dashboards, alerts, SLIs and SLOs
- Code: structured logging middleware with a request id

## Analogy

Suggested: A car's dashboard (metrics), its flight-recorder style black box (logs), and a GPS route history (traces). Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/logging-and-monitoring.mdx` and `src/analogies/logging-and-monitoring/`. Embed the Simulation from `@/simulations/logging-and-monitoring` (T41 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
