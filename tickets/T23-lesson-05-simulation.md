---
id: T23
title: L05 Middleware - simulation
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Build the Simulation for `middleware` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A request travels through a pipeline of middleware (logger, body parser, auth, rate limiter) to the controller and back. The learner can toggle and reorder the steps.

## Break it

- **Auth after the controller**: the private data is already sent before anyone checks who asked.
- **Forget to call `next()`**: the request hangs forever.

## Scope

Only edit `src/simulations/middleware/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
