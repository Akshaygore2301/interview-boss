---
id: T49
title: L18 Object storage - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `object-storage` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A user uploads a photo. Path one: through your server to the bucket (the server's bandwidth fills). Path two: a presigned URL lets the browser upload straight to the bucket, and downloads come from a CDN.

## Break it

- **Files on the server's disk, then add a second server**: half the requests cannot find the file.
- **Public bucket**: anyone can list and download every file.

## Scope

Only edit `src/simulations/object-storage/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
