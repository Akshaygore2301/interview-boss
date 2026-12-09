---
id: T45
title: L16 Scaling - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `scaling` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A traffic slider. A single server's CPU climbs and requests start failing. The learner chooses a bigger server (which hits a ceiling) or adds servers behind a load balancer.

## Break it

- **A server dies**: health checks route traffic around it.
- **Sessions stored on one server**: the user is logged out when the load balancer sends them elsewhere.

## Scope

Only edit `src/simulations/scaling/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
