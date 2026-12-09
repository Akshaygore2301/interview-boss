---
id: T41
title: L14 Logging and monitoring - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `logging-and-monitoring` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

Requests flow through a small system and produce log lines, a latency and error-rate dashboard, and a trace per request.

## Break it

- **Slow database**: latency spikes, an alert fires, the trace shows where the time went.
- **Error burst**: the learner follows a request id through the logs to the cause.

## Scope

Only edit `src/simulations/logging-and-monitoring/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
