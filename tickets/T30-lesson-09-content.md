---
id: T30
title: L09 Clustering and sharding - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `clustering-and-sharding` following `docs/lesson-authoring.md`.

## Covers

- When one database machine is not enough
- Clustering: several machines acting as one
- Sharding (partitioning) by key: range vs hash
- Choosing a shard key, hot shards
- Rebalancing and consistent hashing

## Analogy

Suggested: A library too big for one building, split into branches by the first letter of the author's surname. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/clustering-and-sharding.mdx` and `src/analogies/clustering-and-sharding/`. Embed the Simulation from `@/simulations/clustering-and-sharding` (T31 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
