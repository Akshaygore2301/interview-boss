---
id: T27
title: L07 Databases - simulation
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Build the Simulation for `databases` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

The learner looks up a user: without an index the database scans every row; with an index it jumps straight to it, with a row counter showing the difference.

## Break it

- **Crash mid-transfer without a transaction**: money leaves one account and never arrives in the other. With a transaction, nothing changes.

## Scope

Only edit `src/simulations/databases/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
