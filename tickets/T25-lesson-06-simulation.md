---
id: T25
title: L06 Authentication and authorization - simulation
type: dependent
depends_on: [T15]
status: in_review
review: human
---

Build the Simulation for `authentication-and-authorization` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

A user logs in and receives a session cookie or a JWT (toggle). Each later request shows the token checked (authentication), then the user's role checked (authorization).

## Break it

- **Expired token**: 401, log in again.
- **Wrong role**: 403, known user but not allowed.
- **Tampered JWT**: the signature check fails.

## Scope

Only edit `src/simulations/authentication-and-authorization/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
