---
id: T28
title: L08 Replication - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `replication` following `docs/lesson-authoring.md`.

## Covers

- Why copy data: surviving failures, scaling reads
- Leader-follower replication
- Synchronous vs asynchronous replication and replication lag
- Failover
- Multi-leader ('master-master') and write conflicts

## Analogy

Suggested: Several photocopies of a notebook: one person writes in the original and the copies catch up. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/replication.mdx` and `src/analogies/replication/`. Embed the Simulation from `@/simulations/replication` (T29 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
