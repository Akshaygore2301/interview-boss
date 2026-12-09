---
id: T43
title: L15 Backend security - simulation
type: dependent
depends_on: [T15]
status: todo
review: human
---

Build the Simulation for `backend-security` on the shared framework, following `docs/lesson-authoring.md`.

## Concept

An attacker console against a login form. The learner tries a SQL injection payload and a password brute force.

## Break it

- **Turn off parameterized queries**: the injection logs the attacker in.
- **Turn off rate limiting**: the brute force eventually guesses the password.

## Scope

Only edit `src/simulations/backend-security/`.

## Done when

- Uses the shared control bar and captions; never autoplays.
- Every "break it" control works and its caption explains what went wrong.
- Reviewed with the `review-animations` skill; findings fixed.
- Type check and lint pass.
