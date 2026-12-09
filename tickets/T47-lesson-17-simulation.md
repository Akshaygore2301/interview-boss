---
id: T47
title: L17 Concurrency vs parallelism - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `concurrency-and-parallelism` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A timeline of tasks on CPU cores. Mode one: one core switching between tasks while others wait on I/O. Mode two: several cores running tasks at once.

## Break it

- **Two threads increment a counter**: updates are lost (race condition); add a lock and they are not.
- **CPU-heavy task on the event loop**: every other request freezes.

## Scope

Only edit `src/simulations/concurrency-and-parallelism/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
