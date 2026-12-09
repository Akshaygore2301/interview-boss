---
id: T46
title: L17 Concurrency vs parallelism - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `concurrency-and-parallelism` following `docs/lesson-authoring.md`.

## Covers

- Concurrency (dealing with many things) vs parallelism (doing many things at once)
- Processes, threads, the event loop
- I/O-bound vs CPU-bound work
- Race conditions and locks
- How Node.js handles concurrency, and worker threads

## Analogy

Suggested: One chef juggling several dishes (concurrency) vs several chefs cooking at once (parallelism). Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/concurrency-and-parallelism.mdx` and `src/analogies/concurrency-and-parallelism/`. Embed the Simulation from `@/simulations/concurrency-and-parallelism` (T47 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
