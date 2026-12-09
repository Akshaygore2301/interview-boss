---
id: T19
title: L03 REST API design - simulation
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Build the Simulation for `rest-api-design` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A request builder for a library API: the learner picks a method and path (`GET /books/42`, `POST /books`) and sees the request travel, the server act, and the response with its status code.

## Break it

- **Delete with GET**: a search engine crawler follows the link and wipes the data.
- **Rename a field without versioning**: an old mobile app breaks.

## Scope

Only edit `src/simulations/rest-api-design/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
