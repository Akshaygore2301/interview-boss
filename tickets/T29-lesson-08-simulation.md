---
id: T29
title: L08 Replication - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `replication` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A leader and two followers. Writes go to the leader and stream to the followers with visible lag; reads can go to any copy. A toggle switches to multi-leader.

## Break it

- **Read right after a write from a lagging follower**: you see stale data.
- **Kill the leader**: a follower is promoted (failover).
- **Multi-leader conflict**: two leaders accept different writes to the same row.

## Scope

Only edit `src/simulations/replication/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
