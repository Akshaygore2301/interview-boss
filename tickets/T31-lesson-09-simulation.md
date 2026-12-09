---
id: T31
title: L09 Clustering and sharding - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `clustering-and-sharding` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

Users are distributed across shards by a key (toggle range vs hash). The learner adds users and watches where they land.

## Break it

- **Celebrity user**: one shard is overloaded (hot shard).
- **Add a shard with modulo hashing**: almost every user moves; with consistent hashing, few do.

## Scope

Only edit `src/simulations/clustering-and-sharding/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
