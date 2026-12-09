---
id: T21
title: L04 Routing and controllers - simulation
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Build the Simulation for `routing-and-controllers` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A request arrives; the router checks it against its route table row by row, hands it to the matching controller, which calls a service and the database, and the response travels back.

## Break it

- **No matching route**: the request ends in a 404.
- **Overlapping routes in the wrong order**: `/users/:id` swallows `/users/me`.

## Scope

Only edit `src/simulations/routing-and-controllers/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
