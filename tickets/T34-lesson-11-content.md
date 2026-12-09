---
id: T34
title: L11 Task queues and background jobs - content
type: dependent
depends_on: [T15]
status: todo
review: human
---

Write the Lesson `task-queues-and-background-jobs` following `docs/lesson-authoring.md`.

## Covers

- Why some work should not happen inside the request
- Producers, queues, workers
- Retries, acknowledgements, at-least-once delivery, idempotency
- Dead letter queues
- Scheduled jobs (cron)
- Code: enqueueing a job and a worker

## Analogy

Suggested: A restaurant's order rail: the waiter pins the ticket and goes back to customers; cooks pick tickets when ready. Replace it if a clearer one exists. Add an analogy figure only if it explains better than text.

## Scope

Only edit `src/content/lessons/task-queues-and-background-jobs.mdx` and `src/analogies/task-queues-and-background-jobs/`. Embed the Simulation from `@/simulations/task-queues-and-background-jobs` (T35 builds it; until then it is a stub) and describe it as specified there.

## Done when

- Every section of the Lesson template is present.
- Interview corner and Go deeper meet the authoring guide.
- Factual claims are checked against the Go deeper sources.
- Type check and lint pass.
