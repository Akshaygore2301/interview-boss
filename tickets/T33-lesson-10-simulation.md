---
id: T33
title: L10 Caching - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `caching` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

Requests go to the database with a latency counter. The learner adds a cache: misses fill it, hits return fast, and the hit rate and average latency update live. A TTL slider is included.

## Break it

- **Update the database without invalidating**: users see stale data.
- **Cache goes down**: every request hits the database at once (stampede).

## Scope

Only edit `src/simulations/caching/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
