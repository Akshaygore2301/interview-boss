---
id: T35
title: L11 Task queues and background jobs - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `task-queues-and-background-jobs` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A user uploads a video. Without a queue the request waits and times out. With a queue the job is enqueued, the user gets an instant reply, and workers pull jobs. The learner can add workers and watch the queue drain.

## Break it

- **Worker crashes mid-job**: the job was not acknowledged, so it is retried.
- **Poison message**: a job that always fails moves to the dead letter queue.

## Scope

Only edit `src/simulations/task-queues-and-background-jobs/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
